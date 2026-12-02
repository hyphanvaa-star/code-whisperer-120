"""Cost Index mail search keeps every subject wording FOE may use and drops mail without the table."""
import ast
import re
import unittest
from pathlib import Path

source = Path(__file__).parents[1] / "pc_agent.py"
tree = ast.parse(source.read_text(encoding="utf-8"))
names = {"RE_CI_SUBJECT", "RE_CI_TEXT"}
picked = [n for n in tree.body if (isinstance(n, ast.FunctionDef) and n.name in ("ci_mail_hit", "ci_body_hit"))
          or (isinstance(n, ast.Assign) and any(getattr(t, "id", "") in names for t in n.targets))]
ns = {"re": re}
exec(compile(ast.Module(body=picked, type_ignores=[]), str(source), "exec"), ns)


class CiMail(unittest.TestCase):
    def test_subject_variants(self):
        for subject in ["UPDATE COST INDEX OCT2026", "Cost Index", "RE: update cost-index", "FW: COSTINDEX Q1", "New CI value"]:
            self.assertTrue(ns["ci_mail_hit"](subject, ""), subject)

    def test_body_mention_counts_when_subject_differs(self):
        self.assertTrue(ns["ci_mail_hit"]("FOE notice", "summary of Cost Index value effective from 29OCT2026"))

    def test_unrelated_mail_dropped(self):
        for subject in ["AIRCRAFT TECHNICAL SUMMARY 02 DEC 2026", "INCIDENT REPORT", "Taxi-out Fuel Q4"]:
            self.assertFalse(ns["ci_mail_hit"](subject, "see attachment"), subject)

    def test_body_needs_aircraft_table(self):
        self.assertTrue(ns["ci_body_hit"]("<p>Cost Index value</p><table><td>A320</td><td>A330</td></table>"))
        self.assertFalse(ns["ci_body_hit"]("<p>What is the cost index today?</p>"))


if __name__ == "__main__":
    unittest.main()
