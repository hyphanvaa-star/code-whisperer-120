# -*- coding: utf-8 -*-
"""Trợ lý PC cho Dispatch Board — chạy trên máy công ty.

Web gửi lệnh (in GD tới máy RICOH, ghi file xuống ổ D:, mở Outlook Web...);
script này nhận lệnh và thực hiện như tool gốc.

CÁCH DÙNG (không cần gõ lệnh):
    Double-click file "cai-tro-ly.bat" đi kèm — nó tự cài Python + thư viện
    rồi chạy trợ lý này. Cấu hình đã được ghi sẵn bên dưới (DEFAULT_*) hoặc
    trong file pc_agent_config.json nằm cạnh script. Muốn đổi thì sửa file
    pc_agent_config.json: {"url": ..., "token": ..., "tool_dir": ...}
"""

from __future__ import annotations

import base64
import json
import os
import re
import shutil
import sys
import threading
import time
import traceback
from datetime import datetime, timedelta, timezone
from pathlib import Path

import socket

import requests

# Tên miền có bản ghi DNS thừa trỏ tới trang đỗ tên miền (Hostinger) — bỏ qua
# các IP đó để không bị ngắt kết nối (10054) khi máy chọn trúng IP sai.
_BAD_IPS = {"2.57.91.91"}
_orig_getaddrinfo = socket.getaddrinfo


def _getaddrinfo_skip_bad(host, *a, **kw):
    res = _orig_getaddrinfo(host, *a, **kw)
    good = [r for r in res if r[4][0] not in _BAD_IPS]
    return good or res


socket.getaddrinfo = _getaddrinfo_skip_bad

VERSION = "6.27"
POLL_URL = "/api/public/pc-agent/poll"
REPORT_URL = "/api/public/pc-agent/report"
POLL_INTERVAL_S = 3

# Cấu hình mặc định — ghi sẵn để người dùng chỉ cần double-click, không gõ lệnh.
DEFAULT_URL = "https://soheedispatch.cloud"
DEFAULT_TOKEN = "Hydeptrai@123"


def _load_config() -> dict:
    """Ưu tiên: biến môi trường > pc_agent_config.json cạnh script > mặc định."""
    cfg: dict = {}
    cfg_path = Path(__file__).resolve().with_name("pc_agent_config.json")
    try:
        if cfg_path.is_file():
            cfg = json.loads(cfg_path.read_text(encoding="utf-8"))
    except Exception:
        pass
    return {
        "url": (os.environ.get("PC_AGENT_URL") or (cfg.get("url") if not any(x in str(cfg.get("url") or "") for x in ("code-whisperer", "dispatch-tool-v3")) else "") or DEFAULT_URL).rstrip("/"),
        "token": os.environ.get("PC_AGENT_TOKEN") or cfg.get("token") or DEFAULT_TOKEN,
        "user": os.environ.get("PC_AGENT_USER") or cfg.get("user") or "",
        "tool_dir": os.environ.get("PC_TOOL_DIR") or cfg.get("tool_dir") or "",
        "_cfg_path": cfg_path,
    }


_CFG = _load_config()
BASE_URL = _CFG["url"]
TOKEN = _CFG["token"]
USER = _CFG["user"]
def _machine_id() -> str:
    """Mã máy cố định (tên máy + MAC) — web dùng để giao lệnh đúng máy đã bấm, không sang máy khác cùng mạng."""
    import hashlib
    import uuid
    return hashlib.sha256(f"{socket.gethostname()}|{uuid.getnode():012x}".encode()).hexdigest()[:24]


AGENT_ID = _machine_id()
PAIR = [""]  # mã ghép do trình duyệt trên chính máy này gửi tới (tài khoản đang ngồi máy)
LOCAL_PORT = 47321
_ALLOWED_ORIGINS = ("https://soheedispatch.cloud", "http://localhost:8080")


def _origin_ok(origin: str) -> bool:
    o = (origin or "").rstrip("/")
    return o in _ALLOWED_ORIGINS or bool(re.fullmatch(r"https://[a-z0-9-]+\.lovable\.app", o))


def _local_server() -> None:
    """Cổng nội bộ 127.0.0.1: web trên máy này báo ai đang đăng nhập, hoặc bấm tắt trợ lý."""
    from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

    class H(BaseHTTPRequestHandler):
        def log_message(self, *a):
            pass

        def _head(self, code: int) -> bool:
            origin = self.headers.get("Origin") or ""
            ok = _origin_ok(origin)
            self.send_response(code if ok else 403)
            if ok:
                self.send_header("Access-Control-Allow-Origin", origin)
                self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
                self.send_header("Access-Control-Allow-Headers", "Content-Type")
                self.send_header("Access-Control-Allow-Private-Network", "true")
                self.send_header("Vary", "Origin")
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            return ok

        def do_OPTIONS(self):
            self._head(204)

        def do_POST(self):
            n = min(int(self.headers.get("Content-Length") or 0), 4096)
            try:
                body = json.loads(self.rfile.read(n) or b"{}")
            except Exception:
                body = {}
            if not self._head(200):
                return
            if self.path == "/pair":
                tok = str(body.get("token") or "")
                if re.fullmatch(r"p1\.[0-9a-f-]{36}\.\d+\.[0-9a-f]{64}", tok):
                    if tok.split(".")[1] != (PAIR[0].split(".")[1] if PAIR[0] else ""):
                        log("✓ đã nhận tài khoản đang ngồi máy từ trình duyệt")
                    PAIR[0] = tok
                self.wfile.write(json.dumps({"ok": True, "version": VERSION, "aid": AGENT_ID}).encode())
            elif self.path == "/stop":
                self.wfile.write(b'{"ok": true}')
                self.wfile.flush()
                log("Trợ lý tắt theo lệnh từ web.")
                try:
                    post(POLL_URL, {"version": VERSION, "offline": True, "pair": PAIR[0], "user": USER, "aid": AGENT_ID})
                except Exception:
                    pass
                os._exit(0)
            elif self.path == "/update":
                # Không tắt ở đây: vòng chính tự cài ở điểm an toàn (giữa hai lượt nhận lệnh).
                ok, why = _start_update_now()
                self.wfile.write(json.dumps({"ok": ok, "reason": why, "version": VERSION}).encode())
            else:
                self.wfile.write(b'{"ok": false}')

    try:
        ThreadingHTTPServer(("127.0.0.1", LOCAL_PORT), H).serve_forever()
    except OSError as exc:
        log(f"⚠ không mở được cổng nội bộ {LOCAL_PORT}: {exc}")


def _save_config(**kw) -> None:
    """Ghi nhớ cấu hình (vd tool_dir người dùng chọn) vào pc_agent_config.json."""
    try:
        cur = {}
        p: Path = _CFG["_cfg_path"]
        if p.is_file():
            cur = json.loads(p.read_text(encoding="utf-8"))
        cur.update(kw)
        p.write_text(json.dumps(cur, ensure_ascii=False, indent=2), encoding="utf-8")
    except Exception:
        pass

FOLDER_NAME = "GENDEC"
PRINTER_HINT = "RICOH"
LOOKBACK_H = 7 * 24
# Excel 1-based sheet index, copies, orientation — same PRINT_PLAN as tool gốc.
PRINT_PLAN = [
    (3, 5, "portrait"),
    (5, 1, "landscape"),
    (6, 1, "landscape"),
    (7, 2, "landscape"),
]

RE_DIGITS = re.compile(r"\d+")
RE_AC = re.compile(r"VN[-\s]?A[-\s]?\d{3}", re.IGNORECASE)
RE_TAU = re.compile(r"T[AÀẢ]U", re.IGNORECASE)


def log(msg: str) -> None:
    print(f"[{datetime.now():%H:%M:%S}] {msg}", flush=True)


# --------------------------------------------------------------------------- #
# Máy in
# --------------------------------------------------------------------------- #

def printer_status_text(status: int) -> str:
    bits = []
    table = [
        (0x00000001, "tạm dừng"), (0x00000002, "đang in"), (0x00000004, "lỗi"),
        (0x00000008, "hết giấy"), (0x00000010, "hết mực"), (0x00000020, "kẹt giấy"),
        (0x00000040, "sẵn sàng"), (0x00000080, "offline"), (0x00000200, "bận"),
        (0x00400000, "offline"), (0x00800000, "lỗi nghiêm trọng"),
    ]
    for bit, text in table:
        if status & bit:
            bits.append(text)
    return ", ".join(bits)


def list_printers() -> list[dict]:
    try:
        import win32print
    except ImportError:
        return []
    flags = win32print.PRINTER_ENUM_LOCAL | win32print.PRINTER_ENUM_CONNECTIONS
    try:
        rows = win32print.EnumPrinters(flags, None, 2)
    except Exception:
        rows = []
    try:
        default = str(win32print.GetDefaultPrinter() or "")
    except Exception:
        default = ""
    out = []
    for r in rows:
        name = str(r.get("pPrinterName") or "")
        status = int(r.get("Status") or 0)
        out.append({
            "name": name,
            "note": printer_status_text(status),
            "default": name == default,
        })
    return out


def resolve_printer(hint: str = "") -> str:
    printers = list_printers()
    names = [p["name"] for p in printers]
    if hint and hint in names:
        return hint
    for p in printers:
        if PRINTER_HINT.casefold() in p["name"].casefold():
            return p["name"]
    for p in printers:
        if p["default"]:
            return p["name"]
    return names[0] if names else ""


# --------------------------------------------------------------------------- #
# GD — Outlook GENDEC + in qua Excel
# --------------------------------------------------------------------------- #

def digits_of(text: str) -> str:
    found = RE_DIGITS.findall(str(text or ""))
    return found[-1] if found else ""


def contains_flight(text: str, flight: str) -> bool:
    want = digits_of(flight)
    if not want:
        return False
    return re.search(rf"(?<!\d){re.escape(want)}(?!\d)", str(text or "")) is not None


def normalize_reg(text: str) -> str:
    return re.sub(r"[^A-Z0-9]", "", str(text or "").upper())


def pretty_reg(text: str) -> str:
    n = normalize_reg(text)
    m = re.fullmatch(r"(VN)A(\d{3})", n)
    return f"{m.group(1)}-A{m.group(2)}" if m else (str(text or "").strip() or n)


def extract_gd_reg(path: Path) -> str:
    """Đọc TÀU VNAxxx trong file GD (ưu tiên ô cạnh chữ TÀU)."""
    from openpyxl import load_workbook

    wb = load_workbook(path, data_only=True, read_only=True)
    near: list[str] = []
    all_regs: list[str] = []
    try:
        for ws in wb.worksheets:
            for row in ws.iter_rows(max_row=120, max_col=24, values_only=True):
                texts = [str(c).strip() for c in row if c not in (None, "")]
                if not texts:
                    continue
                joined = " ".join(texts)
                hits = [pretty_reg(m.group(0)) for m in RE_AC.finditer(joined)]
                all_regs.extend(hits)
                if any(RE_TAU.search(t) for t in texts):
                    near.extend(hits)
    finally:
        wb.close()
    if near:
        return near[0]
    uniq = list(dict.fromkeys(normalize_reg(x) for x in all_regs if x))
    return pretty_reg(uniq[0]) if uniq else ""


def _gendec_folders(ns) -> list:
    """Folder GENDEC: ưu tiên hộp chung OMC ('9. GENDEC'), rồi mail cá nhân."""
    found = []
    for store in ns.Stores:
        try:
            root = store.GetRootFolder()
        except Exception:
            continue
        stack = [root]
        while stack:
            folder = stack.pop()
            try:
                name = str(folder.Name or "")
            except Exception:
                continue
            if FOLDER_NAME.casefold() in name.casefold():
                found.append(folder)
            try:
                stack.extend(list(folder.Folders))
            except Exception:
                pass
    # Ưu tiên folder có số (9. GENDEC — hộp chung) lên trước.
    found.sort(key=lambda f: 0 if re.match(r"\d", str(f.Name or "")) else 1)
    return found


def download_gd(flight: str, dest: Path, say) -> Path:
    """Tìm mail GENDEC có số hiệu, tải file XLSX đính kèm."""
    import pythoncom
    import win32com.client

    pythoncom.CoInitialize()
    try:
        outlook = win32com.client.Dispatch("Outlook.Application")
        ns = outlook.GetNamespace("MAPI")
        folders = _gendec_folders(ns)
        if not folders:
            raise RuntimeError("không thấy thư mục GENDEC trong Outlook")
        since = datetime.now() - timedelta(hours=LOOKBACK_H)
        want = digits_of(flight)
        for folder in folders:
            say(f"· thư mục Outlook: {folder.Name}")
            items = folder.Items
            items.Sort("[ReceivedTime]", True)
            for mail in items:
                try:
                    if mail.ReceivedTime.replace(tzinfo=None) < since:
                        break
                    subj = str(mail.Subject or "")
                    body = str(getattr(mail, "Body", "") or "")[:2000]
                    if not (contains_flight(subj, want) or contains_flight(body, want)):
                        continue
                    atts = mail.Attachments
                    for i in range(1, atts.Count + 1):
                        att = atts.Item(i)
                        name = str(att.FileName or "")
                        if not name.lower().endswith((".xlsx", ".xlsm", ".xls")):
                            continue
                        if not contains_flight(name, want) and not contains_flight(subj, want):
                            continue
                        say(f"· thấy {name}")
                        dest.mkdir(parents=True, exist_ok=True)
                        path = dest / name
                        att.SaveAsFile(str(path))
                        return path
                except Exception:
                    continue
        raise RuntimeError(f"không thấy GD {want} trong {FOLDER_NAME} ({LOOKBACK_H // 24} ngày qua)")
    finally:
        pythoncom.CoUninitialize()


def print_sheets(path: Path, printer: str, say) -> None:
    """In qua Excel COM đúng PRINT_PLAN của tool gốc."""
    import pythoncom
    import win32com.client

    win_name = resolve_printer(printer)
    if not win_name:
        raise RuntimeError("không tìm thấy máy in (RICOH)")
    pythoncom.CoInitialize()
    excel = None
    try:
        excel = win32com.client.DispatchEx("Excel.Application")
        excel.Visible = False
        excel.DisplayAlerts = False
        try:
            excel.ActivePrinter = win_name
        except Exception:
            import win32print
            old = win32print.GetDefaultPrinter()
            win32print.SetDefaultPrinter(win_name)
            say(f"· đổi tạm máy in mặc định sang {win_name}")
        say(f"· máy in: {win_name}")
        wb = excel.Workbooks.Open(str(path), ReadOnly=True)
        try:
            for idx, copies, orient in PRINT_PLAN:
                if idx > wb.Worksheets.Count:
                    continue
                say(f"· in sheet {idx} × {copies} ({orient})")
                ws = wb.Worksheets(idx)
                ws.PageSetup.Orientation = 1 if orient == "portrait" else 2
                for copy_no in range(1, copies + 1):
                    ws.PrintOut(Copies=1, ActivePrinter=win_name)
                    say(f"  · sheet {idx}: đã gửi bản {copy_no}/{copies}")
        finally:
            wb.Close(SaveChanges=False)
    finally:
        if excel is not None:
            excel.Quit()
        pythoncom.CoUninitialize()


def _has_d() -> bool:
    """Ổ D còn đó không — thử 3 nhịp (ổ mạng/USB đôi khi 'ngủ' tích tắc rồi tỉnh lại).
    Chỉ khi cả 3 lần đều không thấy mới coi là máy không có ổ D."""
    for i in range(3):
        try:
            if os.path.exists("D:\\") or Path("D:/").exists():
                return True
        except OSError:
            pass
        if i < 2:
            time.sleep(0.5)
    return False


def _fix_drive(p) -> Path:
    r"""Máy không có ổ D thì mọi đích D:\... chuyển sang C:\... (giữ nguyên thư mục con)."""
    s = str(p or "")
    if s[:2].upper() == "D:" and not _has_d():
        s = "C:" + s[2:]
    return Path(s)


def _patch_config_drive(config) -> None:
    """config.get_path / ensure_d_folder của tool gốc cứng ổ D — bọc lại để rơi về ổ C."""
    if getattr(config, "_drive_patched", False):
        return
    gp = getattr(config, "get_path", None)
    if callable(gp):
        def get_path(*a, **k):
            return _fix_drive(gp(*a, **k))
        config.get_path = get_path
    ed = getattr(config, "ensure_d_folder", None)
    if callable(ed):
        def ensure_d_folder(*a, **k):
            try:
                res = ed(*a, **k)
            except Exception:
                res = gp(*a, **k) if callable(gp) else Path("C:/")
            out = _fix_drive(res)
            out.mkdir(parents=True, exist_ok=True)
            return out
        config.ensure_d_folder = ensure_d_folder
    config._drive_patched = True


def _owa_gendec_folders(s, root: str, say) -> list:
    """Liệt kê thư mục GENDEC qua Outlook Web REST (ưu tiên '9. GENDEC')."""
    found = []
    stack = [f"{root}/mailfolders?$top=100"]
    while stack:
        url = stack.pop()
        try:
            r = s.get(url, timeout=30)
            if r.status_code != 200:
                continue
            for f in r.json().get("value", []):
                name = str(f.get("DisplayName") or "")
                fid = str(f.get("Id") or "")
                if FOLDER_NAME.casefold() in name.casefold():
                    found.append((name, fid))
                if int(f.get("ChildFolderCount") or 0) > 0:
                    stack.append(f"{root}/mailfolders/{fid}/childfolders?$top=100")
        except Exception:
            continue
    found.sort(key=lambda x: 0 if re.match(r"\d", x[0]) else 1)
    return found


def _live_owa_tokens(ow, say) -> list:
    """Phiên Outlook Web đang dùng (PIB / FPL / soạn nháp) — không mở Chrome."""
    caches = [None, getattr(ow, "MAIL_TOKEN_CACHE", None)]
    out = []
    for cache in caches:
        try:
            tok = ow._load_cached_token(cache) if cache else ow._load_cached_token()
        except Exception:
            tok = ""
        if not tok or tok in out:
            continue
        try:
            if hasattr(ow, "_token_ok_for_mail") and not ow._token_ok_for_mail(tok):
                continue
            ow._probe_mailbox(tok)
            out.append(tok)
        except Exception:
            continue
    return out


_OWA_CREDS: tuple[str, str] | None = None   # tài khoản từ lần Đăng nhập OWA gần nhất
_OWA_REFRESH_LOCK = threading.Lock()


def _token_left_s(ow, tok: str) -> float:
    try:
        exp = ow._jwt_claims(tok).get("exp")
        return float(exp) - time.time() if isinstance(exp, (int, float)) else -1.0
    except Exception:
        return -1.0


def _owa_silent_refresh(say, timeout_s: float = 90.0) -> str:
    """Lấy phiên Outlook Web mới bằng Chrome ẨN với profile đã đăng nhập sẵn —
    không hiện cửa sổ. Profile còn đăng nhập thì vài giây là xong; Microsoft
    đòi MFA thì trả "" (người dùng phải bấm Đăng nhập OWA)."""
    if not _OWA_REFRESH_LOCK.acquire(timeout=timeout_s + 30):
        return ""
    try:
        _, ow = _load_owa_modules()
        with ow._SESSION_LOCK:  # không đè lúc PIB/Đăng nhập OWA đang mở Chrome
            orig = ow._make_driver
            ow._make_driver = lambda *a, **k: orig(*a, **{**k, "headless": True})
            try:
                tok = ow.ensure_session(
                    timeout_s=timeout_s, on_status=lambda m: None, creds=_OWA_CREDS,
                    show_on_login=False,
                )
            finally:
                ow._make_driver = orig
        try:
            import owa_fpl_watch  # noqa: E402
            _patch_fpl_watch(owa_fpl_watch)
            owa_fpl_watch.ensure_running()
        except Exception:
            pass
        return tok or ""
    except Exception as exc:
        say(f"· tự gia hạn phiên Outlook Web không được ({str(exc)[:120]})")
        return ""
    finally:
        _OWA_REFRESH_LOCK.release()


def _owa_keeper() -> None:
    """Token Outlook Web chỉ sống ~1 giờ. Cứ 2 phút kiểm tra; còn dưới 10 phút
    thì gia hạn ngầm, để nút Outlook Web giữ OK và PIB/FPL/GD luôn có phiên."""
    time.sleep(20)
    while True:
        try:
            _, ow = _load_owa_modules()
            tok = ow._load_cached_token()
            had_session = bool(tok) or _OWA_CREDS is not None
            if had_session and (not tok or _token_left_s(ow, tok) < 600):
                if _owa_silent_refresh(lambda m: log(m)):
                    log("✓ đã tự gia hạn phiên Outlook Web (ngầm)")
                else:
                    log("⚠ chưa tự gia hạn được phiên Outlook Web — cần bấm Đăng nhập OWA")
                    time.sleep(600)  # tránh mở Chrome liên tục khi cần MFA
        except Exception as exc:
            log(f"⚠ owa keeper: {exc}")
        time.sleep(120)


def download_gd_owa(flight: str, dest: Path, say, flight_date: str | None = None) -> Path:
    """Tải GD đúng code gốc gd_print.download_gd, dùng lại phiên Outlook Web
    đang có (PIB/FPL/nháp) — KHÔNG tự mở Chrome đăng nhập, KHÔNG mở Outlook PC."""
    config, ow = _load_owa_modules()
    import gd_print as gp  # module gốc trong PC_TOOL_DIR
    want = gp.digits_of(flight)
    say("· dùng phiên Outlook Web đang có…")
    tokens = _live_owa_tokens(ow, say)
    if not tokens:
        say("· phiên Outlook Web vừa hết hạn — đang tự gia hạn ngầm (không mở cửa sổ)…")
        tok = _owa_silent_refresh(say)
        if tok:
            say("✓ đã gia hạn phiên Outlook Web")
            tokens = [tok]
    if not tokens:
        raise RuntimeError(
            "chưa có phiên Outlook Web còn hạn — bấm Đăng nhập OWA (hoặc tải PIB/FPL) trên web trước rồi in lại"
        )
    last: Exception | None = None
    for token in tokens:
        try:
            return gp.download_gd(want, token=token, dest=dest, on_progress=say,
                                  flight_date=flight_date)
        except ow.OwaAuthError as exc:
            last = exc
            say("· phiên này bị Outlook từ chối — thử phiên khác…")
        except ow.OwaError as exc:
            raise RuntimeError(str(exc)) from exc
    raise RuntimeError(
        "Outlook Web từ chối phiên hiện có — bấm Đăng nhập OWA trên web rồi in lại"
    ) from last


def do_gd_print(payload: dict, say) -> dict:
    flight = str(payload.get("flight") or "")
    crew_regs = [str(r) for r in payload.get("crew_regs") or []]
    printer = str(payload.get("printer") or "")
    dest = _fix_drive(str(payload.get("dest") or "D:/GD"))

    flight_date = str(payload.get("flight_date") or "").strip() or None
    say(f"▶ tìm GD {flight} trong {FOLDER_NAME} (Outlook Web)"
        + (f" — chỉ nhận thư ngày {flight_date}" if flight_date else ""))
    path = download_gd_owa(flight, dest, say, flight_date)
    gd_reg = extract_gd_reg(path)
    say(f"· file: {path.name}")
    say(f"· tàu GD: {gd_reg or '—'}")
    say("· tàu crewlist: " + (" / ".join(crew_regs) or "—"))
    if gd_reg and crew_regs:
        if any(normalize_reg(gd_reg) == normalize_reg(r) for r in crew_regs):
            say(f"✓ tàu khớp: {gd_reg}")
        else:
            raise RuntimeError(
                f"tàu lệch — GD {gd_reg} nhưng crewlist {' / '.join(crew_regs)}. Không in."
            )
    # Dùng bộ in gd_print.py (ép vừa 1 trang, kiểm bằng PDF) — hàm print_sheets
    # cũ trong file này không fit trang nên GD dọc tràn sang tờ 2.
    import gd_print as gp  # module trong PC_TOOL_DIR
    say(f"· dùng bộ in GD {getattr(gp, 'GD_BUILD', '?')} ({Path(gp.__file__).name})")
    gp.print_sheets(path, printer=printer, on_progress=say)
    say("✓ đã gửi máy in")
    return {"gd_reg": gd_reg, "file": path.name}


# --------------------------------------------------------------------------- #
# Các lệnh khác
# --------------------------------------------------------------------------- #

MEL_NAME = re.compile(r"^VNA\d{3}\.pdf$", re.I)


def prune_old_mel(folder: Path, keep: list, say, older_than_s: float = 0, now: float = 0) -> list:
    """Tách MEL mới: xoá VNAxxx.pdf cũ trong folder (không đệ quy) không có trong bộ mới.
    older_than_s > 0: chỉ xoá file sửa lần cuối cũ hơn ngần ấy giây (dọn MEL ca trước)."""
    import time as _time
    want = {k.upper() for k in keep}
    cutoff = (now or _time.time()) - older_than_s if older_than_s > 0 else None
    removed = []
    try:
        entries = list(folder.iterdir())
    except OSError:
        return removed
    for fp in entries:
        try:
            if cutoff is not None and fp.is_file() and fp.stat().st_mtime > cutoff:
                continue
            if fp.is_file() and MEL_NAME.match(fp.name) and fp.name.upper() not in want:
                fp.unlink()
                removed.append(fp.name)
        except OSError as exc:
            say(f"! không xoá được MEL cũ {fp.name}: {exc}")
    if removed:
        say(f"· đã xoá {len(removed)} MEL cũ trong {folder}")
    return removed


def do_mel_clear(payload: dict, say) -> dict:
    """Ca mới (web tắt > 2 giờ): xoá VNAxxx.pdf của ca trước trong folder MEL, giữ file vừa tách gần đây."""
    d = _fix_drive(str(payload.get("dir") or "D:/MEL"))
    if not d.is_dir():
        return {"removed": [], "dir": str(d)}
    removed = prune_old_mel(d, [], say, float(payload.get("older_than_s") or 7200))
    if not removed:
        say(f"· {d}: không có MEL ca trước")
    return {"removed": removed, "dir": str(d)}


def do_save_file(payload: dict, say) -> dict:
    want = str(payload.get("dir") or "D:/")
    d = _fix_drive(want)
    if want[:2].upper() == "D:" and str(d)[:2].upper() != "D:":
        say(f"! máy không thấy ổ D — ghi dự phòng sang {d}")
    name = str(payload.get("name") or "file.bin")
    raw = base64.b64decode(str(payload.get("data_b64") or ""))
    d.mkdir(parents=True, exist_ok=True)
    keep = payload.get("prune_mel_keep")
    if isinstance(keep, list):
        prune_old_mel(d, [str(k) for k in keep], say)
    path = d / name
    path.write_bytes(raw)
    say(f"· đã ghi {path} ({len(raw):,} bytes)")
    return {"path": str(path)}


def do_notice_sync(payload: dict, say) -> dict:
    """Đồng bộ folder notice (ổ mạng công ty) lên web: liệt kê mọi PDF, gửi
    kèm nội dung các file web chưa có / đã đổi kích thước (giới hạn mỗi lượt)."""
    folder = _fix_drive(str(payload.get("dir") or ""))
    if not str(folder) or not folder.is_dir():
        raise RuntimeError(f"Không mở được folder notice: {folder}")
    have = payload.get("have") or {}
    budget = int(payload.get("max_bytes") or 6_000_000)
    files: list[dict] = []
    uploads: list[dict] = []
    seen: set[str] = set()
    used = 0
    pending = 0
    for fp in sorted(folder.rglob("*")):
        try:
            if not fp.is_file() or fp.suffix.lower() != ".pdf" or fp.name.startswith("~$"):
                continue
            key = fp.name.lower()
            if key in seen:
                continue
            seen.add(key)
            size = fp.stat().st_size
        except OSError:
            continue
        files.append({"name": fp.name, "size": size})
        if int(have.get(fp.name) or -1) == size:
            continue
        if used and used + size > budget:
            pending += 1
            continue
        try:
            uploads.append({"name": fp.name, "b64": base64.b64encode(fp.read_bytes()).decode("ascii")})
            used += size
        except OSError:
            pending += 1
        if len(files) > 5000:
            break
    say(f"· folder notice {folder}: {len(files)} PDF · gửi {len(uploads)} · còn {pending}")
    return {"dir": str(folder), "files": files, "uploads": uploads, "pending": pending}


def do_pick_folder(payload: dict, say) -> dict:
    import tkinter as tk
    from tkinter import filedialog

    root = tk.Tk()
    root.withdraw()
    root.attributes("-topmost", True)
    try:
        chosen = filedialog.askdirectory(title=str(payload.get("title") or "Chọn thư mục"), parent=root)
    finally:
        root.destroy()
    return {"path": chosen or ""}


def _find_tool_dir() -> Path:
    """Use bundled tools, including sourceless bytecode; never prompt on retries."""
    def has_tools(directory: Path) -> bool:
        return all(
            any((directory / (name + suffix)).is_file() for suffix in (".py", ".pyc"))
            for name in ("atc_check", "config")
        )

    cfg_dir = str(_CFG.get("tool_dir") or "").strip()
    bundled = Path(__file__).resolve().parent / "tool"
    cands = [bundled]
    cands += [Path(cfg_dir)] if cfg_dir else []
    cands += [
        Path("C:/DispatchBoard"), Path("D:/DispatchBoard"),
        Path.home() / "DispatchBoard", Path.home() / "Desktop" / "DispatchBoard",
    ]
    for c in cands:
        if has_tools(c):
            return c
    raise RuntimeError(
        "Bộ công cụ trong Trợ lý bị thiếu. Tải lại bộ cài mới, giải nén toàn bộ "
        "và bấm cai-tro-ly; không cần chọn thư mục tool bên ngoài."
    )


class _AviwebAccount:
    """Dùng tạm tài khoản AviWeb web gửi kèm lệnh (AVIWEB_USER/AVIWEB_PASS).

    config.get_aviweb_credentials() đọc env trước credentials.json, nên đặt env
    trong lúc chạy lệnh là đủ; xong lệnh trả env cũ để không lẫn sang người khác.
    Thiếu user hoặc pass thì giữ nguyên tài khoản trên máy.
    """

    _KEYS = ("AVIWEB_USER", "AVIWEB_PASS")

    def __init__(self, payload: dict, say):
        self.user = str(payload.get("aviweb_user") or "").strip()
        self.pw = str(payload.get("aviweb_pass") or "")
        self.say = say
        self.old: dict = {}

    def __enter__(self):
        self.old = {k: os.environ.get(k) for k in self._KEYS}
        if self.user and self.pw:
            os.environ["AVIWEB_USER"] = self.user
            os.environ["AVIWEB_PASS"] = self.pw
            self.say(f"· tài khoản AviWeb: {self.user} (lấy từ tài khoản đã lưu trên web)")
        else:
            for k in self._KEYS:
                os.environ.pop(k, None)
            self.say("· web chưa lưu tài khoản AviWeb — dùng tài khoản trên máy này")
        return self

    def __exit__(self, *exc):
        for k, v in self.old.items():
            if v is None:
                os.environ.pop(k, None)
            else:
                os.environ[k] = v
        return False


def do_aviweb_check(payload: dict, say) -> dict:
    """Check trạng thái FPL trên AviWeb bằng Chrome thật (Selenium) — chạy đúng
    code atc_check.py của tool gốc, tài khoản lấy từ config.py trên máy này."""
    tool_dir = _find_tool_dir()
    if str(tool_dir) not in sys.path:
        sys.path.insert(0, str(tool_dir))
    os.chdir(tool_dir)  # config.py / profile Chrome của tool gốc dùng đường dẫn tương đối
    import atc_check  # noqa: E402  (module của tool gốc)

    callsigns = [str(c) for c in payload.get("callsigns") or []]
    headless = bool(payload.get("headless", True))
    say(f"· dùng tool gốc tại {tool_dir}")

    def on_progress(*a) -> None:
        d = a[0] if a else None
        if isinstance(d, dict) and d.get("type") == "line" and d.get("text"):
            say(str(d["text"]), str(d.get("cls") or ""))

    with _AviwebAccount(payload, say):
        res = atc_check.check_flights(callsigns, headless=headless, on_progress=on_progress)
    return {
        "ok": res.ok,
        "failed": res.failed,
        "results": [
            {"callsign": r.callsign, "status": r.status, "flight_time": r.flight_time,
             "reg": r.reg, "dof": r.dof, "error": r.error, "ok": r.ok}
            for r in res.results
        ],
    }


def do_aviweb_messages(payload: dict, say) -> dict:
    """CHG/DLA from an owner-bound web plan; never reuse the FPL filing path."""
    tool_dir = _find_tool_dir()
    if str(tool_dir) not in sys.path:
        sys.path.insert(0, str(tool_dir))
    from aviweb_messages import send_messages
    return send_messages(payload, say, _NoCancel())


def do_aviweb_submit(payload: dict, say) -> dict:
    """Gửi FPL lên AviWeb bằng Chrome thật — chạy atcfpl.submit_fpl() của tool gốc."""
    tool_dir = _find_tool_dir()
    if str(tool_dir) not in sys.path:
        sys.path.insert(0, str(tool_dir))
    os.chdir(tool_dir)
    import atcfpl  # noqa: E402  (module của tool gốc)

    name = str(payload.get("name") or "ATC.txt")
    dest = tool_dir / "data" / "atc"
    dest.mkdir(parents=True, exist_ok=True)
    fpath = dest / name
    # Web gửi xuống dòng kiểu \r\n; ghi thẳng trên Windows thành \r\r\n → mỗi dòng
    # bị tách thành 1 block riêng, AviWeb chỉ nhận dòng đầu. Chuẩn hoá về \n.
    _txt = str(payload.get("text") or "").replace("\r\n", "\n").replace("\r", "\n")
    with open(fpath, "w", encoding="utf-8", newline="\n") as _f:
        _f.write(_txt)
    say(f"· file ATC: {fpath}")

    total = len(atcfpl.read_fpl_blocks(fpath))
    seen: set = set()

    def on_progress(text, flight: str = "") -> None:
        # giống web.py cũ: progress(text, flight)
        if isinstance(text, dict):
            text = text.get("text") or ""
        text = str(text or "")
        if flight and text.startswith(("\u2713", "\u2717")):
            seen.add(flight)  # chuyến gửi lại không bị đếm 2 lần
            text = f"[{len(seen)}/{total}] {text}"
        if text:
            say(text, "bad" if text.startswith("\u2717") else "")

    say("\u00b7 chạy atcfpl.submit_fpl()")
    with _AviwebAccount(payload, say):
        res = atcfpl.submit_fpl(
            fpath, headless=bool(payload.get("headless", True)), on_progress=on_progress,
            cancel=_NoCancel(),
            limit=int(payload["limit"]) if payload.get("limit") else None,
            only_labels=[str(x) for x in (payload.get("only_labels") or [])] or None,
        )
    items = list(getattr(res, "items", []) or [])
    return {
        "ok": len([x for x in items if x.ok]),
        "failed": len([x for x in items if x.attempted and not x.ok]),
        "sent": [x.label for x in items if x.ok],
        "bad": [{"flight": x.label, "why": x.reason, "reason": x.reason}
                for x in items if x.attempted and not x.ok],
        "pending": [x.label for x in items if not x.attempted],
        "missing": list(getattr(res, "failed", []) or []),
    }


_CANCEL = threading.Event()
_CURRENT_JOB: list = [None]
_ABORTS: list = []


class _NoCancel:
    """Báo huỷ khi người dùng bấm Stop trên web (watcher thread hỏi server)."""

    def is_set(self) -> bool:
        return _CANCEL.is_set()

    def wait(self, timeout=None) -> bool:
        return _CANCEL.wait(timeout)

    def add_abort(self, fn) -> None:
        # atcfpl gọi cancel.add_abort(driver.quit) — đóng Chrome khi bấm Stop
        _ABORTS.append(fn)


def _cancel_watcher() -> None:
    while True:
        time.sleep(3)
        jid = _CURRENT_JOB[0]
        if not jid or _CANCEL.is_set():
            continue
        try:
            st = post(POLL_URL, {"status_of": jid}).get("status")
            if st in ("failed", "done", "missing"):
                _CANCEL.set()
                for fn in list(_ABORTS):
                    try:
                        fn()
                    except Exception:
                        pass
                _ABORTS.clear()
                log("⏹ lệnh đã bị huỷ trên web — đang dừng…")
        except Exception:
            pass


def _fpl_dir() -> Path:
    """Thư mục nhận Excel FPL VER. Tool gốc cứng D:\\FPL nhưng không phải máy
    nào cũng có ổ D — thiếu thì rơi về C:\\FPL."""
    if _has_d():
        return Path(r"D:\FPL")
    return Path(r"C:\FPL")


def _patch_fpl_watch(mod):
    r"""owa_fpl_watch gốc cứng đích D:\FPL — máy không có ổ D thì trỏ sang C:\FPL."""
    fpl = str(_fpl_dir())
    for attr in ("DEST", "DEST_DIR", "FPL_DIR", "EXCEL_DIR", "DEST_EXCEL"):
        cur = str(getattr(mod, attr, "") or "")
        if cur.startswith(("D:", "D:/", "D:\\")):
            try:
                setattr(mod, attr, Path(fpl))
            except Exception:
                pass


def _load_owa_modules():
    """Nạp outlook_web_pib / config từ PC_TOOL_DIR — code gốc y hệt tool Windows."""
    tool_dir = _find_tool_dir()
    if str(tool_dir) not in sys.path:
        sys.path.insert(0, str(tool_dir))
    os.chdir(tool_dir)  # config.py / profile Chrome OWA dùng đường dẫn tương đối
    import config  # noqa: E402  (module của tool gốc)
    _patch_config_drive(config)
    import outlook_web_pib  # noqa: E402  (module của tool gốc)
    # Máy không có ổ D: chuyển mọi đích FPL/Excel sang C:\FPL trước khi watcher chạy.
    fpl = _fpl_dir()
    try:
        fpl.mkdir(parents=True, exist_ok=True)
    except OSError:
        pass
    for mod in (config, outlook_web_pib):
        for attr in ("EXCEL_DIR", "FPL_DIR", "DEST_DIR", "DEST"):
            cur = str(getattr(mod, attr, "") or "")
            if cur.startswith(("D:", "D:/", "D:\\")):
                try:
                    setattr(mod, attr, Path(fpl))
                except Exception:
                    pass
    return config, outlook_web_pib


def do_owa_login(payload: dict, say) -> dict:
    """Mở Chrome Outlook Web thật (Selenium) — đúng code start_owa_login() của
    tool gốc, chạy trên máy công ty vì Worker không mở được trình duyệt."""
    _, outlook_web_pib = _load_owa_modules()
    cancel = _NoCancel()

    # Web gửi kèm tài khoản OWA trong payload (kênh job có token) — ưu tiên
    # hơn credentials.json trên máy để auto-login không phụ thuộc file local.
    creds = None
    u = str(payload.get("user") or "").strip()
    p = str(payload.get("pass") or "")
    if u and p:
        creds = (u, p)
        global _OWA_CREDS
        _OWA_CREDS = creds

    say("▶ Mở Chrome ẩn Outlook Web — tự đăng nhập; nếu Microsoft đòi đăng nhập/MFA "
        "sẽ hiện cửa sổ Chrome để xác nhận, xong tự đóng.")
    try:
        outlook_web_pib.ensure_session(
            timeout_s=420.0, on_status=lambda m: say(m), cancel=cancel,
            creds=creds,
        )
    except outlook_web_pib.OwaCancelled as exc:
        say(f"— {exc}")
        return {"logged_in": False, "owa_state": "stale", "cancelled": True}
    say("✓ Đã xác nhận Outlook Web đọc được mailbox.")
    try:
        import owa_fpl_watch  # noqa: E402  (module của tool gốc)
        _patch_fpl_watch(owa_fpl_watch)
        if owa_fpl_watch.ensure_running():
            say("▶ Theo dõi OMC / FLIGHT PLAN mỗi 15 giây.")
        else:
            say("⚠ Phiên Outlook đã có nhưng chưa bật được FPL watch.", "bad")
    except Exception as exc:
        say(f"⚠ FPL watch: {exc}", "bad")
    return {"logged_in": True, "owa_state": "healthy"}


def do_owa_fpl_watch(payload: dict, say) -> dict:
    """Trạng thái watcher OMC / FLIGHT PLAN — đúng owa_fpl_watch.status() gốc."""
    _load_owa_modules()
    import owa_fpl_watch  # noqa: E402  (module của tool gốc)
    _patch_fpl_watch(owa_fpl_watch)
    after = int(payload.get("after") or 0)
    # Trợ lý vừa khởi động lại thì số thứ tự dòng log về 0 — web còn giữ số cũ
    # nên không thấy dòng nào. Số "after" lớn hơn hiện tại → gửi lại từ đầu.
    if after > int(getattr(owa_fpl_watch, "_seq", 0) or 0):
        after = 0
    st = owa_fpl_watch.status(after=after)
    _sync_fpl_dir(st)
    # Web không đọc được ổ máy công ty: gửi kèm file Excel FPL VER (old/new)
    # để web lưu vào kho Excel, tab "Dữ liệu thay đổi theo ver" mới so được.
    try:
        ver = st.get("ver") or {}
        import config  # noqa: E402
        dirs = [Path(st.get("dest_excel") or "data/excel"), Path(st.get("dest") or "."), Path(getattr(config, "EXCEL_DIR", "") or "data/excel"), Path("data/excel"), _fpl_dir()]
        ups = []
        names = {ver.get("old") or "", ver.get("new") or ""}
        # Watcher khởi động lại thì ver trống — vẫn gửi mọi FPL hôm nay trong thư mục FPL.
        today = time.strftime("%Y-%m-%d")
        for f in _fpl_dir().glob("*.xls*"):
            if re.search(r"FLIGHT\s*PLAN|\bFPL\b", f.name, re.I) and \
                    time.strftime("%Y-%m-%d", time.localtime(f.stat().st_mtime)) == today or \
                    re.search(r"FLIGHT\s*PLAN|\bFPL\b", f.name, re.I) and \
                    re.search(r"ON\s*0?%d\s*%s" % (int(time.strftime("%d")), time.strftime("%b").upper()), f.name.upper()):
                names.add(f.name)
        have = payload.get("have")
        def _safe(n):
            c = re.sub(r'[<>:"/\\|?*\x00-\x1f]', "_", n).strip(" .")
            return re.sub(r"\s+", " ", c)
        have_set = {str(x) for x in have} if isinstance(have, list) else None
        for name in names:
            if not name:
                continue
            # Web gửi danh sách file đã có: chỉ bỏ qua khi web thật sự có file.
            if have_set is not None:
                if _safe(name) in have_set:
                    continue
            elif name in _SENT_VER:
                continue
            for d in dirs:
                f = d / name
                if f.is_file() and f.stat().st_size < 25 * 1024 * 1024:
                    ups.append({"name": name, "b64": base64.b64encode(f.read_bytes()).decode()})
                    _SENT_VER.add(name)
                    break
        if ups:
            st["uploads"] = ups
    except Exception as e:  # không làm hỏng lượt dò
        st.setdefault("lines", []).append({"text": f"⚠ Không gửi được file FPL VER lên web: {e}", "cls": "bad"})
    return st


_SENT_VER: set = set()
_SYNCED_FPL: set = set()


def _sync_fpl_dir(st: dict) -> None:
    r"""Watcher gốc chỉ copy sang D:\FPL lúc tải mới. Nếu FPL hôm nay đã nằm sẵn
    trong data/excel (tool gốc tải trước đó, hoặc lúc ấy không có ổ D) thì thư mục
    FPL vẫn trống — chép bù các file FPL VER (cũ/mới + mọi FPL hôm nay) sang đó."""
    try:
        import config  # noqa: E402
        dest = _fpl_dir()
        dest.mkdir(parents=True, exist_ok=True)
        src = Path(st.get("dest_excel") or getattr(config, "EXCEL_DIR", "") or "data/excel")
        if not src.is_dir() or src.resolve() == dest.resolve():
            return
        ver = st.get("ver") or {}
        names = {ver.get("old") or "", ver.get("new") or ""}
        today = time.strftime("%Y-%m-%d")
        for f in src.glob("*.xls*"):
            if re.search(r"FLIGHT\s*PLAN|\bFPL\b", f.name, re.I) and \
                    time.strftime("%Y-%m-%d", time.localtime(f.stat().st_mtime)) == today:
                names.add(f.name)
        copied = []
        for name in names:
            if not name:
                continue
            f, t = src / name, dest / name
            if not f.is_file() or (t.is_file() and t.stat().st_size == f.stat().st_size):
                continue
            shutil.copy2(f, t)
            copied.append(name)
        for name in copied:
            if name in _SYNCED_FPL:
                continue
            _SYNCED_FPL.add(name)
            st.setdefault("lines", []).append({"text": f"✓ chép {name} → {dest}", "cls": "ok"})
            log(f"  ✓ chép {name} → {dest}")
    except Exception as e:
        st.setdefault("lines", []).append({"text": f"⚠ Không chép được FPL sang {_fpl_dir()}: {e}", "cls": "bad"})


def do_owa_pib(payload: dict, say) -> dict:
    """Tải PIB qua Outlook Web — cùng logic start_pib_download() của tool gốc,
    dùng outlook_web_pib.download() thật (Selenium + Outlook REST)."""
    config, outlook_web_pib = _load_owa_modules()

    want = [str(c).strip().upper() for c in (payload.get("callsigns") or []) if str(c).strip()]
    if not want:
        raise RuntimeError("Chưa có số hiệu chuyến bay nào trong cột PIB/WX.")
    hours = float(payload.get("hours") or 10.0)
    overwrite = bool(payload.get("overwrite"))
    cancel = _NoCancel()

    events: list[dict] = []

    def emit(ev: dict) -> None:
        events.append(ev)

    def line(text: str, cls: str = "") -> None:
        emit({"type": "line", "text": text, "cls": cls})
        say(text, cls)

    def digits(s: str) -> str:
        return re.sub(r"\D", "", str(s or ""))

    back = {digits(c): c for c in want if digits(c)}

    def to_input(cs: str) -> str:
        return back.get(digits(cs), cs)

    now = datetime.now(timezone.utc)
    lo, hi = now - timedelta(hours=hours), now + timedelta(hours=hours)
    line(
        f"▶ {len(want)} chuyến · cửa sổ ±{hours:g}h: "
        f"{lo.astimezone():%d/%m %H:%M} → {hi.astimezone():%d/%m %H:%M} LT"
        f"  (= {lo:%d/%m %H:%M} → {hi:%d/%m %H:%M} UTC)"
    )

    seen: set[str] = set()

    def progress(text: str, cs: str = "") -> None:
        if text in seen:
            return
        seen.add(text)
        emit({"type": "line", "text": f"  {text}", "found": to_input(cs)})

    def auth_status(text: str) -> None:
        lower = text.lower()
        if "mfa" in lower or "đăng nhập trên" in lower:
            state = "interactive_required"
        elif "sẵn sàng" in lower:
            state = "healthy"
        elif "kiểm tra" in lower:
            state = "checking"
        else:
            state = "refreshing"
        emit({"type": "owa_state", "text": text, "state": state})
        line(f"· {text}")

    def run_owa(*, force: bool):
        token = outlook_web_pib.ensure_fresh_token(
            timeout_s=420.0, on_status=auth_status, cancel=cancel, force=force,
        )
        line("· nguồn: Outlook Web — PIB chung OMC (SGN/HAN/DAD), thiếu thì mail cá nhân")
        return outlook_web_pib.download(
            token, since=lo, until=hi, callsigns=set(want),
            overwrite=overwrite, on_progress=progress,
            out_dir=config.get_path("pibwx"), cancel=cancel,
        )

    owa_failure: Exception | None = None
    auth_failed = False
    try:
        res = run_owa(force=False)
    except outlook_web_pib.OwaCancelled:
        return {"cancelled": True, "ok": 0, "skipped": 0, "failed": 0, "missing": [],
                "source": "none", "events": events}
    except outlook_web_pib.OwaAuthError as exc:
        line(f"⚠ Phiên Outlook Web đổi giữa lúc tải: {exc}", "bad")
        emit({"type": "owa_state", "text": "Phiên Outlook Web hết hiệu lực", "state": "stale"})
        outlook_web_pib.invalidate_session()
        auth_failed = True
        try:
            line("· Tự làm mới phiên và thử lại một lần…")
            res = run_owa(force=True)
        except outlook_web_pib.OwaCancelled:
            return {"cancelled": True, "ok": 0, "skipped": 0, "failed": 0, "missing": [],
                    "source": "none", "events": events}
        except Exception as retry_exc:
            owa_failure = retry_exc
    except Exception as exc:
        owa_failure = exc

    source = "owa"
    if owa_failure is None:
        saved, skipped = len(res.new), len(res.saved) - len(res.new)
        errors = list(res.errors)
        got = set(res.by_callsign)
        emit({"type": "owa_state", "text": "Outlook Web sẵn sàng", "state": "healthy"})
        try:
            import owa_fpl_watch  # noqa: E402  (module của tool gốc)
            _patch_fpl_watch(owa_fpl_watch)
            owa_fpl_watch.ensure_running()
        except Exception as exc:
            say(f"· không bật được tự tải FPL sau PIB: {exc}")
    else:
        if isinstance(owa_failure, outlook_web_pib.OwaAuthError):
            auth_failed = True
            outlook_web_pib.invalidate_session()
        emit({"type": "owa_state", "text": str(owa_failure),
              "state": "stale" if auth_failed else "error"})
        line(f"✗ Outlook Web không khả dụng: {owa_failure}", "bad")
        line("✗ Không tải được PIB — hãy bấm Đăng nhập Outlook Web rồi thử lại.", "bad")
        return {"ok": 0, "skipped": 0, "failed": len(want), "missing": want,
                "auth_failed": auth_failed, "source": "none", "events": events}

    got_d = {digits(c) for c in got}
    missing = [c for c in want if digits(c) not in got_d]
    for c in missing:
        line(f"✗ {c}: không thấy PIB trong cửa sổ ±{hours:g}h", "bad")
    for e in errors[:10]:
        line(f"✗ {e}", "bad")

    manifest = [
        {"callsign": f.callsign, "filename": f.path.name,
         "new": not f.skipped, "source": source}
        for f in res.saved
        if f.path.is_file() and f.path.stat().st_size > 0
    ]
    manifest = list({x["filename"].casefold(): x for x in manifest}.values())
    # Gửi kèm nội dung PDF lên server (kho pibwx/) để web tự đính kèm lên
    # FliteBrief — giới hạn tổng dung lượng mỗi lượt để không nghẽn report.
    uploads: list[dict] = []
    budget = 16_000_000
    used = 0
    pib_dir = config.get_path("pibwx")
    for item in manifest:
        fp = pib_dir / item["filename"]
        try:
            size = fp.stat().st_size
            if used and used + size > budget:
                continue
            uploads.append({"name": fp.name, "b64": base64.b64encode(fp.read_bytes()).decode("ascii")})
            used += size
        except OSError:
            continue
    return {
        "ok": saved, "skipped": skipped, "failed": len(missing), "missing": missing,
        "files": manifest, "source": source, "auth_failed": auth_failed,
        "folder": str(pib_dir), "events": events, "uploads": uploads,
    }


def _owa_driver(outlook_web_pib):
    """Tìm driver Selenium Chrome OWA mà module gốc đang giữ (thử vài tên biến
    thường gặp vì không đọc được source gốc)."""
    for attr in ("driver", "_driver", "DRV", "drv", "_DRV", "get_driver", "current_driver"):
        d = getattr(outlook_web_pib, attr, None)
        if callable(d):
            try:
                d = d()
            except Exception:
                d = None
        if d is not None and hasattr(d, "get_cookies"):
            return d
    return None


def do_owa_draft(payload: dict, say) -> dict:
    """Soạn nháp trong HỘP THƯ CHUNG omc@vietjetair.com trên Outlook Web (OWA),
    đúng hành vi tool gốc — KHÔNG mở Outlook desktop.

    Cách làm: dùng phiên Chrome OWA đã đăng nhập (Selenium) để lấy cookie +
    X-OWA-CANARY, rồi gọi OWA REST API tạo draft trong mailbox chung
    (POST /api/v2.0/users/omc@vietjetair.com/messages + FileAttachment).
    Cuối cùng mở thẻ Drafts của hộp thư chung trên Chrome để người dùng
    kiểm tra và bấm Send tay. Không gửi thư."""
    config, outlook_web_pib = _load_owa_modules()
    cancel = _NoCancel()

    subject = str(payload.get("subject") or "")
    body = str(payload.get("body") or "")
    to = str(payload.get("to") or "")
    cc = str(payload.get("cc") or "")
    attachments = payload.get("attachments") or []
    # Web gửi kèm thân thư HTML có chữ ký OMC + banner inline (cid:) — REST
    # không tự gắn chữ ký như khi soạn trên giao diện Outlook.
    html = str(payload.get("html") or "")
    inline_atts = payload.get("inline") or []
    mailbox = str(payload.get("mailbox") or getattr(config, "SHARED_MAILBOX", "") or "omc@vietjetair.com")

    # Tài khoản riêng cho nháp (nếu web gửi kèm) — dùng profile Chrome/token
    # "mail" riêng của tool gốc, không đụng phiên PIB.
    creds = None
    u = str(payload.get("user") or "").strip()
    pw = str(payload.get("pass") or "")
    if u and pw:
        creds = (u, pw)
    prof = getattr(outlook_web_pib, "MAIL_PROFILE_DIR", None) if creds else None
    cache = getattr(outlook_web_pib, "MAIL_TOKEN_CACHE", None) if creds else None
    say("▶ Kiểm tra phiên Outlook Web…")
    # Tool gốc dùng token (không giữ driver Selenium) → lấy token đã kiểm tra.
    token = outlook_web_pib.ensure_fresh_token(
        timeout_s=420.0, on_status=lambda m: say(m), cancel=cancel,
        creds=creds, profile_dir=prof, token_cache=cache,
    )
    tmp_dir = Path(os.environ.get("TEMP", ".")) / "pc-agent-owa-draft"
    tmp_dir.mkdir(parents=True, exist_ok=True)
    paths = []
    inline_paths = []
    try:
        for i, att in enumerate(attachments):
            name = str((att or {}).get("name") or f"attachment_{i}.txt")
            name = re.sub(r'[<>:"/\\|?*]', "_", name)
            fp = tmp_dir / name
            fp.write_bytes(base64.b64decode(str((att or {}).get("data_b64") or "")))
            paths.append(fp)
        inline = {}
        for i, att in enumerate(inline_atts if html else []):
            cid = str((att or {}).get("cid") or "").strip()
            data_b64 = str((att or {}).get("data_b64") or "")
            if not cid or not data_b64:
                continue
            name = re.sub(r'[<>:"/\\|?*]', "_", str((att or {}).get("name") or f"inline_{i}.jpg"))
            fp = tmp_dir / f"inline_{i}_{name}"
            fp.write_bytes(base64.b64decode(data_b64))
            inline[cid] = fp
            inline_paths.append(fp)
        draft_id = outlook_web_pib.create_draft(
            token, subject=subject, body=html or body,
            to=[a.strip() for a in to.split(";") if a.strip()],
            cc=[a.strip() for a in cc.split(";") if a.strip()],
            attachments=paths, mailbox=mailbox,
            html=bool(html), inline=inline or None,
        )
        if html:
            say("· đã chèn chữ ký OMC")
    finally:
        for fp in paths + inline_paths:
            try:
                fp.unlink()
            except Exception:
                pass
    say(f"✓ nháp trong hộp thư chung {mailbox}: {subject}")
    for fp in paths:
        say(f"· đính kèm {fp.name}")
    return {"subject": subject, "mailbox": mailbox, "draft_id": draft_id}


def do_outlook_draft(payload: dict, say) -> dict:
    """Soạn nháp Outlook desktop (COM) — ATC/EZFW hoặc mail khác từ web, không
    gửi. Tương đương đoạn tạo MailItem trong tool gốc (atc_ezfw / outlook
    draft): CreateItem(0) = olMailItem, .Attachments.Add() file tạm giải mã từ
    base64, rồi .Save() (và .Display() nếu máy có màn hình) — người dùng tự
    điền người nhận và bấm Send trên Outlook thật."""
    import pythoncom
    import win32com.client

    subject = str(payload.get("subject") or "")
    body = str(payload.get("body") or "")
    to = str(payload.get("to") or "")
    cc = str(payload.get("cc") or "")
    html = payload.get("html")
    attachments = payload.get("attachments") or []

    pythoncom.CoInitialize()
    tmp_dir = Path(os.environ.get("TEMP", ".")) / "pc-agent-draft"
    tmp_dir.mkdir(parents=True, exist_ok=True)
    tmp_paths: list[Path] = []
    try:
        outlook = win32com.client.Dispatch("Outlook.Application")
        mail = outlook.CreateItem(0)  # olMailItem
        mail.Subject = subject
        if html:
            mail.HTMLBody = str(html)
        else:
            mail.Body = body
        if to:
            mail.To = to
        if cc:
            mail.CC = cc
        for i, att in enumerate(attachments):
            name = str((att or {}).get("name") or f"attachment_{i}.txt")
            data_b64 = str((att or {}).get("data_b64") or "")
            raw = base64.b64decode(data_b64) if data_b64 else b""
            path = tmp_dir / f"{i}_{name}"
            path.write_bytes(raw)
            tmp_paths.append(path)
            mail.Attachments.Add(str(path))
            say(f"· đính kèm {name} ({len(raw):,} bytes)")
        mail.Save()
        try:
            mail.Display(False)
        except Exception:
            say("· không mở được cửa sổ soạn thư (máy không có màn hình?) — nháp vẫn nằm trong Drafts")
        say(f"✓ nháp Outlook: {subject}")
        return {"subject": subject}
    finally:
        pythoncom.CoUninitialize()
        for p in tmp_paths:
            try:
                p.unlink(missing_ok=True)
            except Exception:
                pass

def _find_pdf(obj, depth=0):
    """Tìm file PDF / bytes PDF trong kết quả trả về của module gốc."""
    if depth > 4 or obj is None:
        return None
    if isinstance(obj, (bytes, bytearray)) and bytes(obj[:4]) == b"%PDF":
        return bytes(obj)
    if isinstance(obj, (str, Path)):
        try:
            f = Path(obj)
            if f.suffix.lower() == ".pdf" and f.is_file():
                return f
        except Exception:
            return None
        return None
    if isinstance(obj, dict):
        for k in ("pdf", "path", "file", "pdf_path", "saved", "data", "content"):
            if k in obj:
                r = _find_pdf(obj[k], depth + 1)
                if r is not None:
                    return r
        vals = obj.values()
    elif isinstance(obj, (list, tuple, set)):
        vals = obj
    else:
        vals = [getattr(obj, a) for a in ("path", "pdf", "file", "content", "data") if hasattr(obj, a)]
    for v in vals:
        r = _find_pdf(v, depth + 1)
        if r is not None:
            return r
    return None


def _meta(obj, *keys):
    if isinstance(obj, dict):
        for k in keys:
            if obj.get(k):
                return str(obj[k])
    for k in keys:
        v = getattr(obj, k, None)
        if v:
            return str(v)
    if isinstance(obj, (list, tuple)):
        for v in obj:
            m = _meta(v, *keys)
            if m:
                return m
    return ""


def do_defect_pdf(payload: dict, say) -> dict:
    """Tải PDF "AIRCRAFT TECHNICAL SUMMARY" hôm nay qua Outlook Web — gọi đúng
    defect_summary.py của tool gốc; web tự đọc PDF thành bảng Tàu/Defect."""
    import inspect
    _, outlook_web_pib = _load_owa_modules()
    import defect_summary  # noqa: E402  (module của tool gốc)
    say("▶ Tìm mail AIRCRAFT TECHNICAL SUMMARY hôm nay…")
    fn = getattr(defect_summary, "fetch_today_pdf", None) or getattr(defect_summary, "pull_today")
    params = inspect.signature(fn).parameters
    kw = {}
    if "on_status" in params:
        kw["on_status"] = lambda m: say(str(m))
    if "on_progress" in params:
        kw["on_progress"] = lambda *a: say(" ".join(map(str, a)))
    args = []
    first = next(iter(params), "")
    if first in ("token", "tok", "access_token") or "token" in params:
        token = outlook_web_pib.ensure_fresh_token(timeout_s=420.0, on_status=lambda m: say(m), cancel=_NoCancel(), force=False)
        if first in ("token", "tok", "access_token"):
            args.append(token)
        else:
            kw["token"] = token
    res = fn(*args, **kw)
    pdf = _find_pdf(res)
    if pdf is None:
        raise RuntimeError(f"Không thấy file PDF defect summary trong kết quả: {str(res)[:300]}")
    if isinstance(pdf, Path):
        name, data = pdf.name, pdf.read_bytes()
    else:
        name, data = (_meta(res, "name", "filename") or "defect_summary.pdf"), pdf
    say(f"✓ Lấy được {name}")
    return {
        "name": name, "b64": base64.b64encode(data).decode(),
        "subject": _meta(res, "subject", "Subject"),
        "sent": _meta(res, "mail_sent_text", "sent", "sent_at", "mail_sent", "received_at", "SentDateTime", "when"),
        "slot": _meta(res, "slot"),
    }


RE_EFB = re.compile(r"EFB-[A-Z0-9]+(?:[/.-][A-Z0-9]+)*", re.I)


def _efb_via_owa_session(say) -> dict | None:
    """Dùng phiên Outlook Web (Chrome) đã đăng nhập sẵn — không mở Outlook PC."""
    try:
        config, ow = _load_owa_modules()
        token = ow._load_cached_token() or ow._load_cached_token(ow.MAIL_TOKEN_CACHE)
        if not token:
            raise RuntimeError("không có token cache")
    except Exception as e:
        say(f"· chưa có phiên Outlook Web ({e})")
        return None
    s = ow._rest_session(token)
    boxes = [getattr(config, "OMC_SHARED_MAILBOX", "") or "", ""]
    for box in boxes:
        label = box or "hộp cá nhân"
        hits = []
        # $search quét MỌI thư mục (mail EFB có thể bị rule chuyển khỏi Inbox).
        queries = [
            ("/messages", {"$search": '"subject:EFB"', "$top": "50",
                           "$select": "Subject,BodyPreview,ReceivedDateTime"}),
            ("/mailfolders/inbox/messages", {"$orderby": "ReceivedDateTime desc", "$top": "200",
                           "$select": "Subject,BodyPreview,ReceivedDateTime"}),
        ]
        for path, params in queries:
            try:
                r = s.get(ow.rest_root(box) + path, params=params, timeout=30)
            except Exception as e:
                say(f"· lỗi đọc Outlook Web ({label}): {e}")
                continue
            if r.status_code != 200:
                say(f"· Outlook Web {label} {path}: HTTP {r.status_code} {r.text[:160]}")
                continue
            vals = r.json().get("value", [])
            say(f"· {label} {path}: {len(vals)} mail")
            for m in vals:
                subj = str(m.get("Subject") or "")
                hit = RE_EFB.search(subj) or (
                    "efb" in subj.casefold() and RE_EFB.search(str(m.get("BodyPreview") or "")))
                if hit:
                    hits.append((str(m.get("ReceivedDateTime") or ""), hit.group(0), subj))
            if hits:
                break
        if hits:
            hits.sort(reverse=True)
            when, val, subj = hits[0]
            say(f"✓ Mã EFB mới nhất (Outlook Web, {label}): {val}")
            return {"value": val, "subject": subj, "when": when}
        say(f"· không thấy mail EFB trong {label}")
    return None


def do_owa_efb(payload: dict, say) -> dict:
    """Đọc mã EFB mới nhất từ mail EFB hộp thư chung OMC. Ưu tiên phiên
    Outlook Web đã đăng nhập; chỉ dùng Outlook desktop (COM) khi không có."""
    say("▶ Tìm mail EFB qua phiên Outlook Web đã đăng nhập...")
    got = _efb_via_owa_session(say)
    if got:
        return got
    if not payload.get("allow_desktop"):
        raise RuntimeError("Không tìm thấy mail EFB qua Outlook Web (xem các dòng · ở trên). Có thể điền tay ô EFB.")
    import pythoncom
    import win32com.client

    say("▶ Tìm mail EFB mới nhất trong Outlook...")
    pythoncom.CoInitialize()
    try:
        outlook = win32com.client.Dispatch("Outlook.Application")
        ns = outlook.GetNamespace("MAPI")
        # Duyệt mọi store; ưu tiên thư mục có chữ EFB, sau đó tới Inbox.
        # Lưu ý: duyệt ns.Stores có thể văng lỗi OLE khi Outlook chưa cấu hình
        # xong tài khoản — khi đó quay về hộp thư mặc định (Inbox).
        efb_folders, inboxes = [], []
        stores = []
        try:
            count = ns.Stores.Count
            for i in range(1, count + 1):
                try:
                    stores.append(ns.Stores.Item(i))
                except Exception:
                    pass
        except Exception as e:
            say(f"· không duyệt được danh sách hộp thư ({e}) — dùng Inbox mặc định")
        for store in stores:
            try:
                root = store.GetRootFolder()
            except Exception:
                continue
            stack = [root]
            while stack:
                folder = stack.pop()
                try:
                    name = str(folder.Name or "")
                except Exception:
                    continue
                if "efb" in name.casefold():
                    efb_folders.append(folder)
                elif name.casefold() == "inbox":
                    inboxes.append(folder)
                try:
                    stack.extend(list(folder.Folders))
                except Exception:
                    pass
        if not efb_folders and not inboxes:
            try:
                inboxes.append(ns.GetDefaultFolder(6))  # olFolderInbox
            except Exception as e:
                raise RuntimeError(
                    "Outlook chưa sẵn sàng (chưa đăng nhập/cấu hình tài khoản): "
                    f"{e}"
                )
        for folder in efb_folders + inboxes:
            say(f"· thư mục Outlook: {folder.Name}")
            items = folder.Items
            items.Sort("[ReceivedTime]", True)
            scanned = 0
            for mail in items:
                scanned += 1
                if scanned > 60:
                    break
                try:
                    subj = str(mail.Subject or "")
                except Exception:
                    continue
                if "efb" not in subj.casefold():
                    continue
                body = str(getattr(mail, "Body", "") or "")[:3000]
                m = RE_EFB.search(subj) or RE_EFB.search(body)
                if not m:
                    continue
                when = ""
                try:
                    when = mail.ReceivedTime.isoformat()
                except Exception:
                    pass
                say(f"✓ Mã EFB mới nhất: {m.group(0)} ({subj[:60]})")
                return {"value": m.group(0), "subject": subj, "when": when}
        raise RuntimeError("Không thấy mail EFB nào trong hộp thư chung.")
    finally:
        pythoncom.CoUninitialize()


RE_CI_SUBJECT = re.compile(r"cost\s*[-_]?\s*(?:index|indices|idx)|\bCI\b|chỉ\s*số\s*chi\s*phí", re.I)
RE_CI_TEXT = re.compile(r"cost\s*[-_]?\s*(?:index|indices|idx)", re.I)
CI_MAIL_MAX = 6
CI_BODY_MAX = 400_000


def ci_mail_hit(subject: str, preview: str) -> bool:
    """Mail có thể là thông báo Cost Index: tiêu đề nhắc cost index / CI, hoặc nội dung nhắc cost index."""
    return bool(RE_CI_SUBJECT.search(str(subject or "")) or RE_CI_TEXT.search(str(preview or "")))


def ci_body_hit(html: str) -> bool:
    """Chỉ gửi về web những mail có bảng theo loại tàu trong nội dung."""
    text = str(html or "")
    return bool(RE_CI_TEXT.search(text) and re.search(r"A\s*3[23][01]", text))


def do_owa_ci_mail(payload: dict, say) -> dict:
    """Tìm mail Cost Index của FOE qua phiên Outlook Web; web tự đọc bảng trong nội dung mail.
    Chỉ đọc, không đánh dấu hay di chuyển thư."""
    from urllib.parse import quote
    config, ow = _load_owa_modules()
    say("▶ Tìm mail Cost Index trong Outlook Web…")
    token = ow.ensure_fresh_token(timeout_s=420.0, on_status=lambda m: say(str(m)), cancel=_NoCancel(), force=False)
    s = ow._rest_session(token)
    select = "Id,Subject,BodyPreview,ReceivedDateTime"
    found: dict = {}
    boxes = []
    for box in [getattr(config, "OMC_SHARED_MAILBOX", "") or "", ""]:
        if box not in boxes:
            boxes.append(box)
    for box in boxes:
        label = box or "hộp cá nhân"
        # $search quét mọi thư mục (rule có thể chuyển mail khỏi Inbox); Inbox gần đây phòng khi tiêu đề viết khác.
        queries = [("/messages", {"$search": '"%s"' % q, "$top": "50", "$select": select})
                   for q in ("cost index", "costindex", "cost idx")]
        queries.append(("/mailfolders/inbox/messages", {"$orderby": "ReceivedDateTime desc", "$top": "200", "$select": select}))
        for path, params in queries:
            try:
                r = s.get(ow.rest_root(box) + path, params=params, timeout=45)
            except Exception as e:
                say(f"· lỗi đọc Outlook Web ({label}): {e}")
                continue
            if r.status_code != 200:
                say(f"· Outlook Web {label} {path}: HTTP {r.status_code} {r.text[:160]}")
                continue
            for m in r.json().get("value", []):
                subj = str(m.get("Subject") or "")
                when = str(m.get("ReceivedDateTime") or "")
                mid = str(m.get("Id") or "")
                if mid and ci_mail_hit(subj, m.get("BodyPreview")):
                    found.setdefault((subj, when), (when, box, mid, subj))
        say(f"· {label}: {len(found)} mail nhắc Cost Index")
    mails = []
    for when, box, mid, subj in sorted(found.values(), reverse=True):
        if len(mails) >= CI_MAIL_MAX:
            break
        try:
            r = s.get(ow.rest_root(box) + "/messages/" + quote(mid, safe=""),
                      params={"$select": "Subject,Body,ReceivedDateTime,From"},
                      headers={"Prefer": 'outlook.body-content-type="html"'}, timeout=45)
        except Exception as e:
            say(f"· lỗi đọc mail «{subj}»: {e}")
            continue
        if r.status_code != 200:
            say(f"· mail «{subj}»: HTTP {r.status_code}")
            continue
        data = r.json()
        html = str((data.get("Body") or {}).get("Content") or "")
        if not ci_body_hit(html):
            continue
        sender = ((data.get("From") or {}).get("EmailAddress") or {})
        mails.append({"subject": subj, "received": when, "html": html[:CI_BODY_MAX],
                      "from": str(sender.get("Name") or sender.get("Address") or "")})
        say(f"✓ {subj} ({when[:10]})")
    if not mails:
        say("· không thấy mail nào có bảng Cost Index trong nội dung")
    return {"mails": mails}


# Đài khí tượng chỉ có địa chỉ IP — máy chủ web bị chặn, trợ lý gửi request hộ.
_MET_HOSTS = {"113.161.121.25", "14.177.232.218", "118.69.213.84", "www.metoc.navy.mil", "metoc.navy.mil"}
_HTTP_SESSIONS: dict = {}


def do_http_fetch(payload: dict, say) -> dict:
    import base64
    from urllib.parse import urlparse
    url = str(payload.get("url") or "")
    host = (urlparse(url).hostname or "").lower()
    if host not in _MET_HOSTS:
        raise RuntimeError(f"không cho phép tải từ {host or '?'}")
    key = str(payload.get("session") or host)[:40]
    sess = _HTTP_SESSIONS.get(key)
    if sess is None:
        sess = requests.Session()
        _HTTP_SESSIONS[key] = sess
    method = str(payload.get("method") or "GET").upper()
    headers = {k: v for k, v in (payload.get("headers") or {}).items()
               if k.lower() not in ("cookie", "host", "content-length")}
    body = payload.get("body")
    timeout = float(payload.get("timeout_s") or 120)
    r = sess.request(method, url, headers=headers,
                     data=body.encode("utf-8") if isinstance(body, str) else None,
                     timeout=timeout, allow_redirects=True)
    return {
        "status": r.status_code,
        "content_type": r.headers.get("content-type", ""),
        "body_b64": base64.b64encode(r.content).decode("ascii"),
    }


HANDLERS = {
    "http_fetch": do_http_fetch,
    "gd_print": do_gd_print,
    "save_file": do_save_file,
    "mel_clear": do_mel_clear,
    "pick_folder": do_pick_folder,
    "aviweb_check": do_aviweb_check,
    "aviweb_submit": do_aviweb_submit,
    "aviweb_messages": do_aviweb_messages,
    "owa_login": do_owa_login,
    "owa_fpl_watch": do_owa_fpl_watch,
    "owa_pib": do_owa_pib,
    "owa_draft": do_owa_draft,
    "outlook_draft": do_outlook_draft,
    "defect_pdf": do_defect_pdf,
    "owa_efb": do_owa_efb,
    "owa_ci_mail": do_owa_ci_mail,
}


# --------------------------------------------------------------------------- #
# Vòng lặp chính
# --------------------------------------------------------------------------- #

_UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
       "(KHTML, like Gecko) Chrome/126.0 Safari/537.36")
_SESSION = None


def _session():
    global _SESSION
    if _SESSION is None:
        _SESSION = requests.Session()
        _SESSION.headers.update({"User-Agent": _UA, "x-pc-agent-token": TOKEN})
    return _SESSION


def post(path: str, body: dict) -> dict:
    """Dùng chung 1 kết nối (keep-alive); bị tường lửa cắt thì mở lại kết nối mới."""
    global _SESSION
    last = None
    for attempt in range(3):
        try:
            r = _session().post(BASE_URL + path, json=body, timeout=30)
            r.raise_for_status()
            return r.json()
        except (requests.ConnectionError, requests.Timeout) as e:
            last = e
            try:
                _SESSION.close()
            except Exception:
                pass
            _SESSION = None
            time.sleep(2 * (attempt + 1))
    raise last


def _report_ok(jid: str, result: dict) -> None:
    """Gửi kết quả lệnh. Gói có file đính kèm (FPL VER) lớn hay bị mạng công ty
    cắt giữa chừng → gửi lại từng phần nhỏ hơn: chỉ 1 file, rồi không file.
    File chưa gửi được bỏ khỏi danh sách "đã gửi" để lượt sau gửi lại."""
    try:
        post(REPORT_URL, {"id": jid, "ok": True, "result": result})
        return
    except (requests.ConnectionError, requests.Timeout):
        ups = result.get("uploads") or []
        if not ups:
            raise
    for keep in (ups[:1], []):
        for u in ups[len(keep):]:
            _SENT_VER.discard(u.get("name"))
        r = dict(result)
        if keep:
            r["uploads"] = keep
        else:
            r.pop("uploads", None)
        try:
            post(REPORT_URL, {"id": jid, "ok": True, "result": r})
            if len(keep) < len(ups):
                log(f"  ⚠ mạng cắt gói lớn — đã gửi {len(keep)}/{len(ups)} file FPL VER, phần còn lại gửi lượt sau")
            return
        except (requests.ConnectionError, requests.Timeout):
            continue
    raise requests.ConnectionError("mạng cắt kết nối khi gửi kết quả")


_UPDATE_CHECK = [0.0]
_UPD_REMOTE = [""]
_LAST_BEAT = [0.0]
_BEAT_CACHE: dict = {"printers": [], "paths_exist": {}}


def _base_dir() -> Path:
    return Path(__file__).resolve().parent.parent


def _read_update_status() -> dict:
    """Kết quả lần tự cập nhật gần nhất (bootstrap.py ghi update_status.json)."""
    try:
        d = json.loads((_base_dir() / "update_status.json").read_text(encoding="utf-8"))
        return d if isinstance(d, dict) else {}
    except Exception:
        return {}


def _update_fields() -> dict:
    """Gửi kèm nhịp tim: web hiện nhãn cam khi bản trên máy cũ hơn / cập nhật lỗi."""
    st = _read_update_status()
    out = {"latest": _UPD_REMOTE[0]}
    if st.get("ok") is False and _version_newer(str(st.get("want") or ""), VERSION):
        out["update_error"] = str(st.get("error") or "không rõ lỗi")[:300]
        out["update_want"] = str(st.get("want") or "")
    return out


def _maybe_self_update() -> None:
    """Chỉ GHI NHẬN có bản mới (mỗi 10 phút) — không bao giờ tự tắt giữa ca.
    Bản mới được cài lúc bật trợ lý đầu ca (bootstrap.py), hoặc khi người dùng
    bấm "Cập nhật ngay" trên web (cổng nội bộ /update)."""
    if time.time() - _UPDATE_CHECK[0] < 600:
        return
    _UPDATE_CHECK[0] = time.time()
    try:
        import urllib.request
        with urllib.request.urlopen(f"{BASE_URL}/agent/manifest.json?t={int(time.time())}", timeout=15) as r:
            remote = str(json.loads(r.read()).get("version") or "")
    except Exception:
        return
    if remote and remote != _UPD_REMOTE[0] and _version_newer(remote, VERSION):
        log(f"ⓘ Có bản mới {remote} — sẽ cài khi bật lại trợ lý (đầu ca) hoặc bấm Cập nhật trên web")
    _UPD_REMOTE[0] = remote


_UPDATE_WANTED = threading.Event()


def _start_update_now() -> tuple[bool, str]:
    """Người dùng bấm cập nhật trên web: không bao giờ báo bận.
    Chỉ ghi nhận yêu cầu; vòng chính cài ngay ở lượt kế (rảnh thì trong ~1 giây),
    đang chạy lệnh thì cài ngay khi lệnh đó xong — không cắt ngang lệnh nào,
    cũng không nhận lệnh mới trước khi cập nhật."""
    if not (_base_dir() / "bootstrap.py").exists():
        return False, "no_bootstrap"
    _UPDATE_WANTED.set()
    if _CURRENT_JOB[0]:
        log("⟳ Có yêu cầu cập nhật từ web — cài ngay khi lệnh đang chạy xong")
        return True, "queued"
    return True, ""


def _run_requested_update() -> None:
    """Gọi ở đầu vòng chính (không có lệnh nào đang chạy hay vừa nhận)."""
    if not _UPDATE_WANTED.is_set() or _CURRENT_JOB[0]:
        return
    boot = _base_dir() / "bootstrap.py"
    if not boot.exists():
        _UPDATE_WANTED.clear()
        return
    import subprocess
    subprocess.Popen([sys.executable, str(boot), "--after", str(os.getpid())],
                     cwd=str(boot.parent), close_fds=True,
                     creationflags=0x00000008 | 0x08000000 if os.name == "nt" else 0)
    log("⟳ Cập nhật theo yêu cầu từ web — trợ lý khởi động lại")
    os._exit(0)


def _beat_body() -> dict:
    return {"version": VERSION, "printers": _BEAT_CACHE["printers"], "paths_exist": _BEAT_CACHE["paths_exist"],
            "user": USER, "pair": PAIR[0], "aid": AGENT_ID, **_update_fields()}


def _heartbeat_keeper() -> None:
    """Luồng nhịp tim riêng: lệnh dài (Chrome Outlook, tải file nặng) không làm chấm AGENT xám."""
    while True:
        time.sleep(15)
        if time.time() - _LAST_BEAT[0] < 30:
            continue
        try:
            # Kết nối riêng, không đụng phiên keep-alive của vòng lệnh chính.
            r = requests.post(BASE_URL + POLL_URL, json={**_beat_body(), "heartbeat_only": True}, timeout=20,
                              headers={"User-Agent": _UA, "x-pc-agent-token": TOKEN})
            if r.ok:
                _LAST_BEAT[0] = time.time()
        except Exception:
            pass


def _warn_update_failed() -> None:
    """Đầu ca cập nhật lỗi: báo một hộp thông báo (không chặn trợ lý), vẫn chạy bản cũ."""
    f = _update_fields()
    if not f.get("update_error") or os.name != "nt":
        return
    msg = (f"Trợ lý Sohee chưa cập nhật được lên bản {f['update_want']}.\n"
           f"Lý do: {f['update_error']}\n\nĐang tiếp tục chạy bản {VERSION} bình thường.")
    log("⚠ " + msg.replace("\n", " "))
    def show():
        try:
            import ctypes
            ctypes.windll.user32.MessageBoxW(None, msg, "Trợ lý Sohee", 0x30 | 0x40000)
        except Exception:
            pass
    threading.Thread(target=show, name="update-warn", daemon=True).start()


def _version_newer(remote: str, local: str) -> bool:
    t = lambda v: tuple(int(x) if x.isdigit() else 0 for x in str(v).strip().split(".")) if str(v).strip() else ()
    return t(remote) > t(local)


def main() -> int:
    global TOKEN
    if not TOKEN:
        try:
            TOKEN = input("Nhập mã kết nối trợ lý (PC_AGENT_TOKEN, hỏi quản trị): ").strip()
        except Exception:
            TOKEN = ""
        if TOKEN:
            _save_config(token=TOKEN)
    if not BASE_URL or not TOKEN:
        print("Thiếu PC_AGENT_URL hoặc PC_AGENT_TOKEN — xem README.md")
        return 2
    global USER
    threading.Thread(target=_local_server, name="local-pair", daemon=True).start()
    log(f"Trợ lý PC v{VERSION} — kết nối {BASE_URL}" + (f" · tài khoản {USER}" if USER else ""))
    warned = False
    check_paths: list[str] = []
    threading.Thread(target=_cancel_watcher, daemon=True).start()
    threading.Thread(target=_owa_keeper, name="owa-keeper", daemon=True).start()
    threading.Thread(target=_heartbeat_keeper, name="heartbeat", daemon=True).start()
    _warn_update_failed()
    while True:
        try:
            _run_requested_update()
            _maybe_self_update()
            paths_exist = {"D:\\": _has_d()}
            for p in check_paths:
                try:
                    paths_exist[p] = _fix_drive(p).is_dir()
                except OSError:
                    paths_exist[p] = False
            _BEAT_CACHE["printers"] = list_printers()
            _BEAT_CACHE["paths_exist"] = paths_exist
            d = post(POLL_URL, {
                "version": VERSION,
                "printers": _BEAT_CACHE["printers"],
                "paths_exist": paths_exist,
                "user": USER,
                "pair": PAIR[0],
                "aid": AGENT_ID,
                **_update_fields(),
            })
            _LAST_BEAT[0] = time.time()
            if USER and not PAIR[0] and d.get("paired") is False and not warned:
                warned = True
                log(f"⚠ Không tìm thấy tài khoản '{USER}' — xoá dòng \"user\" trong pc_agent_config.json rồi mở lại trợ lý để nhập lại.")
            check_paths = [str(p) for p in d.get("check_paths") or []]
            for job in d.get("jobs") or []:
                jid, kind = job["id"], job["kind"]
                log(f"◆ lệnh {kind} ({jid[:8]})")
                lines: list[dict] = []

                sent = {"n": 0, "t": 0.0}

                def flush(force: bool = False, _jid=jid, _lines=lines, _sent=sent) -> None:
                    # Đẩy log lên web ngay khi đang chạy (tab Công cụ hỗ trợ thấy từng dòng).
                    if _sent["n"] >= len(_lines):
                        return
                    if not force and time.time() - _sent["t"] < 1.5:
                        return
                    chunk = _lines[_sent["n"]:]
                    try:
                        post(POLL_URL, {"progress_of": _jid, "lines": chunk})
                        _sent["n"] += len(chunk)
                    except Exception:
                        pass
                    _sent["t"] = time.time()

                def say(text: str, cls: str = "") -> None:
                    lines.append({"text": text, "cls": cls})
                    log("  " + text)
                    flush()

                handler = HANDLERS.get(kind)
                _CANCEL.clear()
                _CURRENT_JOB[0] = jid
                try:
                    if handler is None:
                        raise RuntimeError(f"trợ lý không biết lệnh {kind!r}")
                    result = handler(job.get("payload") or {}, say)
                except Exception as exc:
                    traceback.print_exc()
                    result = None
                    err = str(exc)
                if result is not None:
                    result["lines"] = lines
                    try:
                        _report_ok(jid, result)
                        log(f"✓ xong {kind}")
                    except Exception as exc:
                        # Lệnh đã chạy xong nhưng mạng cắt lúc gửi kết quả: không biến
                        # thành lỗi lệnh, chỉ ghi lại; web sẽ hỏi lại ở lượt sau.
                        log(f"⚠ {kind}: chạy xong nhưng chưa gửi được kết quả về web ({exc}) — lượt sau gửi lại")
                else:
                    try:
                        post(REPORT_URL, {
                            "id": jid, "ok": False,
                            "result": {"error": err, "lines": lines},
                        })
                    except Exception as exc2:
                        log(f"⚠ không gửi được báo lỗi về web: {exc2}")
                    log(f"✗ {kind}: {err}")
                _CURRENT_JOB[0] = None
        except KeyboardInterrupt:
            return 0
        except Exception as exc:
            log(f"lỗi kết nối: {exc} — thử lại sau 10s")
            time.sleep(10)
            continue
        _UPDATE_WANTED.wait(POLL_INTERVAL_S)


if __name__ == "__main__":
    sys.exit(main())
