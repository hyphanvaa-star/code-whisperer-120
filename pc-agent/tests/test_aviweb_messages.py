"""Offline only: no requests and no real AviWeb submission."""
import sys
import threading
import unittest
from pathlib import Path
from datetime import datetime, timezone, timedelta
from unittest.mock import Mock, patch
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tool'))
import aviweb_messages as bridge
from aviweb_sender import AviWebSender, AviWebSendError

NOW = datetime(2026, 11, 25, 9, 15, tzinfo=timezone.utc)
TARGET = {'callsign':'VJC874','dep':'VVDN','arr':'RKSI','dof':'261125','reg':'VN-A523','std':'2026-11-25T09:00:00Z'}
DLA = '(DLA-VJC874-VVDN0928-RKSI-DOF/261125)'
CHG = '(CHG-VJC874-VVDN0928-RKSI-DOF/261125\r\n-9/A21N/M\r\n-10/SDGHIRWYZ/LB1\r\n-13/VVDN0928\r\n-18/PBN/A1B1 DOF/261125 REG/VNA523 OPR/VIETJET AIR)'

class Messages(unittest.TestCase):
    def test_dla_exact_content(self):
        self.assertEqual(bridge.validate_content('DLA', DLA, [TARGET], NOW), DLA+'\r\n')
    def test_chg_exact_content_preserves_multiword(self):
        self.assertEqual(bridge.validate_content('CHG', CHG, [TARGET], NOW), CHG+'\r\n')
    def test_reordered_batch(self):
        second = {**TARGET,'callsign':'VJC875'}
        value = DLA.replace('874','875')+'\r\n'+DLA
        self.assertTrue(bridge.validate_content('DLA',value,[TARGET,second],NOW).startswith('(DLA-VJC875'))
    def test_no_extra_or_missing_callsigns(self):
        for content, expected in [(DLA,[TARGET,{**TARGET,'callsign':'VJC875'}]),(DLA+'\n'+DLA,[TARGET])]:
            with self.subTest(content=content):
                with self.assertRaises(AviWebSendError): bridge.validate_content('DLA',content,expected,NOW)
    def test_wrong_route_and_dof(self):
        for value in [DLA.replace('RKSI','VVTS'), DLA.replace('261125','261124')]:
            with self.assertRaises(AviWebSendError): bridge.validate_content('DLA',value,[TARGET],NOW)
    def test_time_validation(self):
        for clock in ['2400','1260','123','ABCD']:
            with self.assertRaises(AviWebSendError): bridge.validate_content('DLA',DLA.replace('0928',clock),[TARGET],NOW)
    def test_chg_13_same_as_header(self):
        with self.assertRaises(AviWebSendError): bridge.validate_content('CHG',CHG.replace('-13/VVDN0928','-13/VVDN1028'),[TARGET],NOW)
    def test_chg_15_and_16_never_sent(self):
        for field in ['15/N0450F350 DCT','16/RKSS0430']:
            with self.assertRaises(AviWebSendError): bridge.validate_content('CHG',CHG.replace('-18/','-'+field+'\r\n-18/'),[TARGET],NOW)
    def test_reg_and_dof_locked(self):
        for value in [CHG.replace('VNA523','VNA999'), CHG.replace(' DOF/261125',''), CHG.replace(' DOF/261125',' DOF/261124')]:
            with self.assertRaises(AviWebSendError): bridge.validate_content('CHG',value,[TARGET],NOW)
    def test_operational_limits(self):
        for dt in [NOW-timedelta(hours=6,seconds=1), NOW+timedelta(hours=24,seconds=1)]:
            with self.assertRaises(AviWebSendError): bridge.validate_content('DLA',DLA,[{**TARGET,'std':dt.isoformat()}],NOW)
        for dt in [NOW-timedelta(hours=6), NOW+timedelta(hours=24)]:
            self.assertEqual(bridge.validate_content('DLA',DLA,[{**TARGET,'std':dt.isoformat()}],NOW),DLA+'\r\n')
    def test_only_chg_and_dla(self):
        for op in ['FPL','CNL','CHG ROUTE']:
            with self.assertRaises(AviWebSendError): bridge.validate_content(op,DLA,[TARGET],NOW)
    def test_rejects_outside_content(self):
        with self.assertRaises(AviWebSendError): bridge.validate_content('DLA',DLA+'oops',[TARGET],NOW)
    def test_duplicate_token(self):
        with self.assertRaises(AviWebSendError): bridge.validate_content('CHG',CHG.replace('OPR/','DOF/261125 OPR/'),[TARGET],NOW)
    def test_rows_full_identity(self):
        row=Mock()
        row.find_elements.side_effect=[[Mock(text=t) for t in ['','VJC874','FPL','VVDN','RKSI','25/11/2026','09:00']], [Mock(text=t) for t in ['', 'Callsign', 'ATS MSG', 'DEP', 'DEST', 'Date of Flight', 'Updated']]]
        self.assertEqual(bridge.VerifiedAviWebSender._row_identity(row),('VJC874','VVDN','RKSI','261125'))
    def test_unknown_layout_fails_closed(self):
        row=Mock();row.find_elements.side_effect=[[Mock(text=t) for t in ['VJC874','VVDN','RKSI','25/11/2026']],[]]
        with self.assertRaises(AviWebSendError): bridge.VerifiedAviWebSender._row_identity(row)
    def test_no_click_without_verified_row(self):
        sender=bridge.VerifiedAviWebSender([TARGET]);button=Mock(text='Submit')
        with self.assertRaises(AviWebSendError): sender._safe_click(Mock(),button)
        button.click.assert_not_called()
    def test_submit_native_error_does_not_retry(self):
        sender=bridge.VerifiedAviWebSender([TARGET]);button=Mock(text='Submit');button.click.side_effect=RuntimeError('uncertain')
        driver=Mock()
        driver.find_elements.return_value=[Mock()]
        with patch.object(sender,'_verify_bound'):
            with self.assertRaises(RuntimeError): sender._safe_click(driver,button)
        self.assertEqual(button.click.call_count,1);driver.execute_script.assert_not_called()
    def test_same_row_replaced_invalidates_binding(self):
        sender=bridge.VerifiedAviWebSender([TARGET]); sender.bound=Mock(id='old');sender.current_callsign='VJC874';sender.bound_snapshot=('VJC874','VVDN','RKSI','261125')
        other=Mock(id='new')
        with patch.object(sender,'_candidates',return_value=[other]),patch.object(sender,'_row_identity',return_value=sender.bound_snapshot),patch('aviweb_messages.datetime') as clock:
            clock.fromisoformat.return_value=NOW;clock.now.return_value=NOW
            with self.assertRaises(AviWebSendError): sender._verify_bound(Mock(current_url=sender.PROCESSED))
    def test_duplicate_row_blocks_submit(self):
        sender=bridge.VerifiedAviWebSender([TARGET]);sender.bound=Mock(id='a');sender.current_callsign='VJC874';sender.bound_snapshot=('VJC874','VVDN','RKSI','261125')
        with patch.object(sender,'_candidates',return_value=[Mock(id='a'),Mock(id='b')]),patch.object(sender,'_row_identity',return_value=sender.bound_snapshot),patch('aviweb_messages.datetime') as clock:
            clock.fromisoformat.return_value=NOW;clock.now.return_value=NOW
            with self.assertRaises(AviWebSendError): sender._verify_bound(Mock(current_url=sender.PROCESSED))
    def test_rejected_notice_never_counts_sent(self):
        sender=bridge.VerifiedAviWebSender([TARGET]);driver=Mock(current_url=sender.PROCESSED)
        notice=Mock(text='Request rejected');notice.is_displayed.return_value=True
        driver.find_elements.side_effect=[[],[notice]]
        with patch.object(sender,'_verify_bound'),patch.object(AviWebSender,'_addresses_and_submit',return_value='form closed'):
            with self.assertRaises(AviWebSendError): sender._addresses_and_submit(driver)
        self.assertEqual(sender.results,[])
    def test_success_receipt(self):
        sender=bridge.VerifiedAviWebSender([TARGET]);sender.current_callsign='VJC874';driver=Mock(current_url=sender.PROCESSED);driver.find_elements.return_value=[]
        with patch.object(sender,'_verify_bound'),patch.object(AviWebSender,'_addresses_and_submit',return_value='submitted'):
            self.assertEqual(sender._addresses_and_submit(driver),'submitted')
        self.assertEqual(sender.results,[{'callsign':'VJC874','evidence':'submitted'}])
    def test_first_uncertain_message_stops_batch_no_retry(self):
        sender=AviWebSender(headless=True);driver=Mock();emits=[]
        with patch.object(sender,'_driver',return_value=(driver,None)),patch.object(sender,'_login'),patch.object(sender,'_send_dla',side_effect=AviWebSendError('uncertain')) as send:
            result=sender.send('DLA',DLA+'\n'+DLA.replace('874','875'),'test-only','test-only',lambda t,l:emits.append(t),threading.Event())
        self.assertEqual(send.call_count,1);self.assertEqual(result['sent'],0);self.assertEqual(result['total'],2);self.assertEqual(len(result['errors']),1)

class OperatorSubmitAndVaadin(unittest.TestCase):
    WANT=('VJC874','VVDN','RKSI','261125')
    @staticmethod
    def el(text):
        e=Mock(text='');e.get_attribute.return_value=text;return e
    def row(self,cells,headers):
        r=Mock();r.find_elements.side_effect=lambda by,xp:[self.el(t) for t in (cells if xp=='./td' else headers)];return r
    def test_vaadin_header_cells_are_read(self):
        r=self.row(['','VJC874','FPL','VVDN','RKSI','25/11/2026','25/11/2026 08:10'],['#','Callsign','ATS Msg','Dep','Dest','Date of Flight','Update Time'])
        self.assertEqual(bridge.VerifiedAviWebSender._row_identity(r),self.WANT)
    def test_content_fallback_only_exact_row(self):
        sender=bridge.VerifiedAviWebSender([TARGET])
        good=self.row(['VJC874','FPL','VVDN','RKSI','2026-11-25','2026-11-25 08:10'],[])
        self.assertTrue(sender._row_matches(good,self.WANT))
        for cells in (['VJC874','RKSI','VVDN','2026-11-25'],['VJC874','VVDN','RKSI','2026-11-24'],['VJC874','VVDN','RKSI','FILED','2026-11-25'],['VJC874','2026-11-25','VVDN','RKSI','2026-11-25'],['VJC875','VVDN','RKSI','2026-11-25']):
            with self.subTest(cells=cells): self.assertFalse(sender._row_matches(self.row(cells,[]),self.WANT))
    # Real AviWeb Processed layout (26 Nov 2026 screenshot).
    REAL_H=['Aircraft ID','ATS Message','Departure','Destination','Date of Flight','Creation / Update Time','Status']
    WANT334=('VJC334','VVPQ','VVTS','261126')
    def real(self,day,headers=None,first='1'):
        return self.row([first,'+VJC334','CFL','VVPQ (Kien giang)','VVTS (Ho chi minh)',f'2026-11-{day} 15:10','2026-11-26 06:41','Filed'],self.REAL_H if headers is None else headers)
    def test_real_aviweb_headers_identify_row(self):
        self.assertEqual(bridge.VerifiedAviWebSender._row_identity(self.real('26')),self.WANT334)
        self.assertEqual(bridge.VerifiedAviWebSender._row_identity(self.real('26',['']+self.REAL_H)),self.WANT334)
    def test_real_aviweb_only_todays_row_matches(self):
        for headers in (None,[]):
            sender=bridge.VerifiedAviWebSender([TARGET])
            hits=[d for d in ('26','25','24','23') if sender._row_matches(self.real(d,headers),self.WANT334)]
            with self.subTest(headers=headers): self.assertEqual(hits,['26'])
    def test_creation_date_never_stands_in_for_dof(self):
        sender=bridge.VerifiedAviWebSender([TARGET])
        r=self.row(['1','+VJC334','CFL','VVPQ (Kien giang)','VVTS (Ho chi minh)','2026-11-25 12:50','2026-11-26 06:41','Closed'],[])
        self.assertFalse(sender._row_matches(r,self.WANT334))
    def test_aerodrome_cell_needs_plain_icao(self):
        self.assertEqual(bridge._row_icao('VVPQ (Kien giang)'),'VVPQ')
        for bad in ('VVPQ VVTS','VVPQX','(VVPQ)','VVP'): self.assertEqual(bridge._row_icao(bad),'')
    def manual(self):
        sender=bridge.VerifiedAviWebSender([TARGET],manual_submit=True);sender._final_stage=True;sender.current_callsign='VJC874'
        driver=Mock(current_url=sender.PROCESSED);driver.find_elements.return_value=[Mock()]
        return sender,driver
    def test_operator_mode_presses_addressee_submit_itself(self):
        # Người trực chỉ bấm Submit lần 1; sau khi đủ 2 địa chỉ nhận, trợ lý tự bấm Submit lần 2.
        sender,driver=self.manual();button=Mock(text='Submit');driver.execute_script.return_value=True
        with patch.object(sender,'_verify_bound') as verify,patch.object(sender,'_wait_operator_submit') as wait:
            sender._safe_click(driver,button)
        button.click.assert_called_once();wait.assert_not_called();verify.assert_called_once()
    def test_operator_first_submit_is_never_clicked_by_code(self):
        sender,driver=self.manual();sender._final_stage=False;button=Mock(text='Submit')
        with patch.object(sender,'_verify_bound'),patch.object(sender,'_wait_operator_submit',return_value='operator Submit') as wait:
            self.assertEqual(sender._safe_click(driver,button),'operator Submit')
        button.click.assert_not_called();wait.assert_called_once()
    def test_operator_closing_form_without_submit_is_not_sent(self):
        sender,driver=self.manual();sender._final_stage=False;button=Mock(text='Submit')
        class StaleElementReferenceException(Exception): pass
        button.is_enabled.side_effect=StaleElementReferenceException()
        driver.execute_script.side_effect=[None,0]
        with patch.object(sender,'_verify_bound'):
            with self.assertRaises(AviWebSendError): sender._safe_click(driver,button)
        button.click.assert_not_called()
    def test_operator_timeout_is_not_sent(self):
        sender,driver=self.manual();sender._final_stage=False;button=Mock(text='Submit');driver.execute_script.side_effect=lambda js,*a:'contains' in js
        with patch.object(sender,'_verify_bound'),patch.object(bridge,'MANUAL_SUBMIT_WAIT_S',0):
            with self.assertRaises(AviWebSendError): sender._safe_click(driver,button)
        button.click.assert_not_called()
    def test_delay_step_waits_for_operator_then_resumes_on_click(self):
        sender,driver=self.manual();sender._final_stage=False;button=Mock(text='Submit')
        driver.execute_script.side_effect=[None,0,0,1]
        with patch.object(sender,'_verify_bound'),patch.object(bridge.time,'sleep'):
            self.assertEqual(sender._safe_click(driver,button),'operator Submit')
        button.click.assert_not_called();self.assertEqual(driver.execute_script.call_count,4)
    def test_delay_step_closed_without_operator_click_is_not_sent(self):
        sender,driver=self.manual();sender._final_stage=False;button=Mock(text='Submit')
        class StaleElementReferenceException(Exception): pass
        button.is_enabled.side_effect=StaleElementReferenceException();driver.execute_script.side_effect=[None,0]
        with patch.object(sender,'_verify_bound'):
            with self.assertRaises(AviWebSendError): sender._safe_click(driver,button)
        button.click.assert_not_called()
    def dla(self,manual,value='15:10',cls='v-textfield',before_cls='v-textfield',date_after='2026-11-26',boxes=None):
        sender=bridge.VerifiedAviWebSender([TARGET],manual_submit=manual);driver=Mock()
        state={'typed':False}
        def box(i,val,klass):
            b=Mock(id=i);b.is_displayed.return_value=True
            b.get_attribute.side_effect=lambda k:{'value':val(),'class':klass()}[k];return b
        clock=box('t',lambda:value if state['typed'] else '15:00',lambda:cls if state['typed'] else before_cls)
        date=box('d',lambda:date_after if state['typed'] else '2026-11-26',lambda:'v-textfield v-datefield-textfield')
        found=boxes(clock,date) if boxes else [clock,date]
        driver.find_elements.side_effect=lambda how,what:found
        sel=(None,None,None,Mock(),Mock(TAB='TAB'),Mock(),Mock())
        typed=[]
        def type_(d,e,v,c=None): typed.append((e.id,v,c));state['typed']=True
        with patch.object(sender,'_selenium',return_value=sel),patch.object(sender,'_open_row_action'),patch.object(sender,'_verify_bound') as verify,patch.object(sender,'_type_input',side_effect=type_),\
             patch.object(sender,'_safe_click') as click,patch.object(sender,'_addresses_and_submit',return_value='ok') as final,patch.object(bridge.time,'sleep'):
            try: out=sender._send_dla(driver,'(DLA-VJC334-VVPQ1510-VVTS-DOF/261126)')
            except AviWebSendError as e: out=e
        self.verify=verify
        return out,typed,click,final
    def test_delay_time_goes_into_clock_box_without_tab(self):
        out,typed,click,final=self.dla(False)
        self.assertEqual(typed,[('t','15:10',None)]);self.assertEqual(out,'ok');final.assert_called_once();self.verify.assert_called_once()
        self.assertEqual(bridge.delay_clock('0005'),'00:05')
        for bad in ('2460','1560','151','15:10'):
            with self.assertRaises(AviWebSendError): bridge.delay_clock(bad)
    def test_delay_time_rejected_or_different_never_submits(self):
        for kw in ({'value':'15:01'},{'value':''},{'cls':'v-textfield v-textfield-error'},{'date_after':'2026-11-15'}):
            out,typed,click,final=self.dla(False,**kw)
            with self.subTest(kw=kw):
                self.assertIsInstance(out,AviWebSendError);click.assert_not_called();final.assert_not_called()
    def test_delay_never_types_when_clock_box_is_not_unique(self):
        for boxes in (lambda c,d:[d],lambda c,d:[c,Mock(id='x',**{'is_displayed.return_value':True,'get_attribute.side_effect':lambda k:{'value':'09:00','class':''}[k]}),d]):
            out,typed,click,final=self.dla(False,boxes=boxes)
            self.assertIsInstance(out,AviWebSendError);self.assertEqual(typed,[]);click.assert_not_called()
    def test_delay_box_red_before_typing_is_not_a_rejection(self):
        out,typed,click,final=self.dla(False,cls='v-textfield v-textfield-error',before_cls='v-textfield v-textfield-error')
        self.assertEqual(out,'ok')
    def test_delay_red_field_in_operator_mode_is_handed_to_operator(self):
        out,typed,click,final=self.dla(True,cls='v-textfield v-textfield-error')
        self.assertEqual(out,'ok');self.assertGreaterEqual(click.call_count,1)
    PAGE='ATS - Delay\nVVPQ - VVCI - Nov. 27 06:00 UTC\nAircraft Identification\tVJC762\nAircraft Type\tA21N\nRoute\tVVPQ OSOTA3E OSOTA DCT NAH NAH1J VVCI\nDelay Information'
    FWANT=('VJC762','VVPQ','VVCI','261127')
    def test_delay_page_banner_identifies_flight(self):
        self.assertIs(bridge.form_matches(self.PAGE,self.FWANT),True)
        self.assertIs(bridge.form_matches('Processed list',self.FWANT),None)
        for wrong in (('VJC763','VVPQ','VVCI','261127'),('VJC762','VVPQ','VVTS','261127'),('VJC762','VVCI','VVPQ','261127'),('VJC762','VVPQ','VVCI','261126'),('VJC762','VVPQ','VVCI','261227')):
            self.assertIs(bridge.form_matches(self.PAGE,wrong),False)
        self.assertIs(bridge.form_matches(self.PAGE+'\nVVPQ - VVTS - Nov. 27 08:00 UTC',self.FWANT),False)
    def form(self,url,text):
        t={**TARGET,'callsign':'VJC762','dep':'VVPQ','arr':'VVCI','dof':'261127','std':'2026-11-27T06:00:00Z'}
        sender=bridge.VerifiedAviWebSender([t]);sender.bound=Mock(id='a');sender.current_callsign='VJC762';sender.bound_snapshot=self.FWANT
        driver=Mock(current_url=url);driver.execute_script.return_value=text
        return sender,driver
    def check(self,sender,driver):
        with patch('aviweb_messages.datetime') as clock:
            clock.fromisoformat.return_value=NOW;clock.now.return_value=NOW
            sender._verify_bound(driver)
    def test_delay_page_verifies_without_processed_list(self):
        sender,driver=self.form('http://aviweb.vnaic.vn/AviWeb/#!fpldelay/id=18874112',self.PAGE)
        with patch.object(sender,'_candidates',side_effect=AssertionError('list must not be read')): self.check(sender,driver)
        self.assertEqual(sender.form_token,('fpldelay','18874112'))
        driver.execute_script.return_value='Addressees'
        self.check(sender,driver)  # same page id, banner hidden by next step
        driver.current_url='http://aviweb.vnaic.vn/AviWeb/#!fpldelay/id=999'
        with self.assertRaises(AviWebSendError): self.check(sender,driver)
    CWANT=('VJC1312','VVTS','VVPB','261127')
    def snap(self,cs='VJC1312',dep='VVTS',arr='VVPB',dof='DOF/261127',**extra):
        fields=[['aircraftIdentificationField',[cs],''],['aircraftTypeField',['A21N'],''],['departureAerodromeField',[dep],''],
                ['eobtField',['1015'],''],['destinationAerodromeField',[arr],''],['alternateAerodromeField',['VVPQ'],'']]
        return {'fields':fields,'tokens':[dof,'REG/VNA575','OPR/VIETJET AIR'] if dof else ['REG/VNA575'],'inputs':[cs,'A21N',dep,'1015',arr,'VVPQ'],**extra}
    def test_change_form_boxes_identify_flight(self):
        self.assertIs(bridge.form_fields_match(self.snap(),self.CWANT),True)
        self.assertIs(bridge.form_fields_match(self.snap(dep='VVTS (Tan Son Nhat)'),self.CWANT),True)
        for bad in (dict(cs='VJC1314'),dict(dep='VVPQ'),dict(arr='VVTS'),dict(dof='DOF/261128')):
            self.assertIs(bridge.form_fields_match(self.snap(**bad),self.CWANT),False)
        # the alternate VVPQ box never counts as DEP/DEST
        self.assertIs(bridge.form_fields_match(self.snap(),('VJC1312','VVTS','VVPQ','261127')),False)
        for empty in (None,'Loading',{},{'fields':[],'tokens':[],'inputs':[]},self.snap(cs='')):
            self.assertIs(bridge.form_fields_match(empty,self.CWANT),None)
    def test_change_form_without_known_field_names_or_dof_token(self):
        plain={'fields':[['f1',['VJC1312'],'']],'tokens':[],'inputs':['VJC1312','A21N','VVTS','2026-11-27','1015','VVPB']}
        self.assertIs(bridge.form_fields_match(plain,self.CWANT),True)
        self.assertIs(bridge.form_fields_match({**plain,'inputs':['VJC1312','VVPB','2026-11-27','VVTS']},self.CWANT),None)
        self.assertIs(bridge.form_fields_match({**plain,'inputs':['VJC1312','VVTS','2026-11-28','VVPB']},self.CWANT),None)
    def chg(self,snapshot,url='http://aviweb.vnaic.vn/AviWeb/#!fplchange/id=77'):
        t={**TARGET,'callsign':'VJC1312','dep':'VVTS','arr':'VVPB','dof':'261127','std':'2026-11-27T10:15:00Z'}
        sender=bridge.VerifiedAviWebSender([t]);sender.bound=Mock(id='a');sender.current_callsign='VJC1312';sender.bound_snapshot=self.CWANT
        driver=Mock(current_url=url);driver.execute_script.side_effect=lambda js,*a:snapshot[0] if 'location' in js else 'ATS - Change\nAircraft Identification\nAircraft Type'
        return sender,driver
    def test_change_page_verifies_from_boxes_then_blocks_other_flight(self):
        state=[self.snap()];sender,driver=self.chg(state)
        with patch.object(sender,'_candidates',side_effect=AssertionError('list must not be read')): self.check(sender,driver)
        self.assertEqual(sender.form_token,('fplchange','77'))
        state[0]={'fields':[],'tokens':[],'inputs':['VVTSVJCX']};self.check(sender,driver)  # addressee step, same page id
        state[0]=self.snap(cs='VJC1314')
        with self.assertRaises(AviWebSendError) as err: self.check(sender,driver)
        self.assertIn('VJC1314',str(err.exception))
        state[0]=self.snap();driver.current_url='http://aviweb.vnaic.vn/AviWeb/#!fplchange/id=78'
        with self.assertRaises(AviWebSendError): self.check(sender,driver)
    def test_change_form_is_proven_before_typing(self):
        state=[{'fields':[],'tokens':[],'inputs':[]}];sender,driver=self.chg(state)
        def load(_): state[0]=self.snap()
        with patch('aviweb_messages.time.sleep',side_effect=load): sender._await_change_form(driver,self.CWANT)
        self.assertEqual(sender.form_token,('fplchange','77'))
        state=[self.snap(arr='VVDN')];sender,driver=self.chg(state)
        with patch('aviweb_messages.time.sleep') as nap:
            with self.assertRaises(AviWebSendError): sender._await_change_form(driver,self.CWANT)
        nap.assert_not_called()
        state=[{}];sender,driver=self.chg(state)
        with patch('aviweb_messages.time.sleep'):
            with self.assertRaises(AviWebSendError): sender._await_change_form(driver,self.CWANT,timeout=0)
    def test_other_flight_or_blank_page_blocks_submit(self):
        for text in (self.PAGE.replace('VJC762','VJC760'),self.PAGE.replace('VVCI - Nov','VVTS - Nov'),'Loading'):
            sender,driver=self.form('http://aviweb.vnaic.vn/AviWeb/#!fpldelay/id=18874112',text)
            with self.assertRaises(AviWebSendError): self.check(sender,driver)
            button=Mock(text='Submit');driver.find_elements.return_value=[]
            with patch('aviweb_messages.datetime') as clock:
                clock.fromisoformat.return_value=NOW;clock.now.return_value=NOW
                with self.assertRaises(AviWebSendError): sender._safe_click(driver,button)
            button.click.assert_not_called()
    def test_submit_on_verified_page_needs_no_popup_window(self):
        sender,driver=self.form('http://aviweb.vnaic.vn/AviWeb/#!fpldelay/id=18874112',self.PAGE);driver.find_elements.return_value=[]
        button=Mock(text='Submit')
        with patch('aviweb_messages.datetime') as clock:
            clock.fromisoformat.return_value=NOW;clock.now.return_value=NOW
            sender._safe_click(driver,button)
        self.assertEqual(button.click.call_count,1)
    def test_auto_mode_still_clicks_once(self):
        sender=bridge.VerifiedAviWebSender([TARGET]);sender._final_stage=True;button=Mock(text='Submit');driver=Mock();driver.find_elements.return_value=[Mock()]
        with patch.object(sender,'_verify_bound'): sender._safe_click(driver,button)
        self.assertEqual(button.click.call_count,1)
    def test_manual_payload_forces_visible_chrome(self):
        seen=[]
        def fake(self,*a): seen.append((self.manual_submit,self.headless)); return {'sent':0}
        payload={'operation':'DLA','content':DLA,'expected':[{**TARGET,'std':datetime.now(timezone.utc).isoformat()}],'aviweb_user':'t','aviweb_pass':'t','headless':True}
        with patch.object(bridge.VerifiedAviWebSender,'send',fake):
            bridge.send_messages({**payload,'manual_submit':True},lambda *a:None,threading.Event())
            bridge.send_messages(payload,lambda *a:None,threading.Event())
        self.assertEqual(seen,[(True,False),(False,True)])

if __name__=='__main__':unittest.main()


CHANGE_PAGE = ('ATS - Modification\nVVPQ - VVCI - Nov. 27 07:20 UTC\nAircraft Identification\tVJC762\tAircraft Type\tA21N\n'
               'Cruising Speed\tN0455\tCruising Level\tF330\nRoute\tVVPQ OSOTA3E OSOTA/M069F330 M753 TIA NAH1J VVCI\n'
               'Aircraft Information\nAircraft Identification\nSSR Code\nA\nFlight Rules\nFlight Type\nAircraft Number/Type\nWake Turbulence\n'
               'Route Information\nDeparture\nEstimated Off Block\nTime\nDestination\nOther Information\nQualifier\nPBN/A1B2 X\nDOF/261127 X\nReset\nSubmit')
CH_WANT = ('VJC762', 'VVPQ', 'VVCI', '261127')
CH_URL = 'https://aviweb.vnaic.vn/AviWeb/#!fplchg/id=18874112'
ADDR = bridge.VerifiedAviWebSender._ADDRESSEES_XPATH


class ChangeTwoSubmits(unittest.TestCase):
    """Real Change page: banner + edit form; Submit 1 opens the addressee popup."""
    def sender(self, manual=False):
        t = {**TARGET, 'callsign': 'VJC762', 'dep': 'VVPQ', 'arr': 'VVCI', 'dof': '261127', 'std': '2026-11-27T07:20:00Z'}
        s = bridge.VerifiedAviWebSender([t], manual_submit=manual); s.current_callsign = 'VJC762'; s.bound = Mock(id='a'); s.bound_snapshot = CH_WANT
        return s
    @staticmethod
    def el(text='Submit'):
        e = Mock(text=text); e.is_displayed.return_value = True; return e
    def test_banner_callsign_is_not_confused_with_ssr_caption(self):
        self.assertEqual(bridge.shown_callsigns(CHANGE_PAGE), {'VJC762'})
        self.assertIs(bridge.form_matches(CHANGE_PAGE, CH_WANT), True)
        self.assertIs(bridge.form_matches(CHANGE_PAGE.replace('\t', ' '), CH_WANT), True)
        self.assertIs(bridge.form_matches(CHANGE_PAGE.replace('\tVJC762', '\tVJC764'), CH_WANT), False)
        for wrong in (('VJC764', 'VVPQ', 'VVCI', '261127'), ('VJC762', 'VVPQ', 'VVNB', '261127'), ('VJC762', 'VVPQ', 'VVCI', '261128')):
            self.assertIs(bridge.form_matches(CHANGE_PAGE, wrong), False)
    def test_change_page_is_verified_by_its_banner(self):
        s = self.sender(); driver = Mock(current_url=CH_URL); driver.execute_script.return_value = CHANGE_PAGE
        with patch('aviweb_messages.datetime') as clock:
            clock.fromisoformat.return_value = NOW; clock.now.return_value = NOW
            s._verify_bound(driver)
        self.assertEqual(s.form_token, ('fplchg', '18874112'))
    def page(self, buttons, popup_after=1, yes=()):
        """Addressee box appears after `popup_after` looks."""
        looks = {'n': 0}; popup = self.el('')
        def find(by, xp):
            if xp == ADDR:
                looks['n'] += 1
                return [popup] if looks['n'] > popup_after else []
            if 'Yes' in xp: return list(yes)
            return list(buttons)
        driver = Mock(current_url=CH_URL); driver.find_elements.side_effect = find
        return driver
    def test_step1_clicks_page_submit_before_addresses(self):
        s = self.sender(); button = self.el(); driver = self.page([button]); order = []
        with patch.object(s, '_safe_click', side_effect=lambda d, e: order.append(e)), patch.object(bridge.time, 'sleep'):
            s._page_submit(driver)
        self.assertEqual(order, [button])
    def test_step1_runs_before_supplied_address_step_only_for_change(self):
        s = self.sender(); driver = Mock(current_url=CH_URL); driver.find_elements.return_value = []; calls = []
        with patch.object(s, '_page_submit', side_effect=lambda d: calls.append('step1')), patch.object(s, '_verify_bound'), \
             patch.object(AviWebSender, '_addresses_and_submit', side_effect=lambda d: calls.append('addr') or 'form closed'):
            def supplied(self_, d, m): return self_._addresses_and_submit(d)
            with patch.object(AviWebSender, '_send_chg', supplied): self.assertEqual(s._send_chg(driver, CHG), 'form closed')
            self.assertEqual(calls, ['step1', 'addr']); self.assertFalse(s._page_submit_first)
            s._addresses_and_submit(driver)  # Delay path: no extra page Submit
        self.assertEqual(calls, ['step1', 'addr', 'addr'])
    def test_step1_needs_one_submit_and_an_opened_popup(self):
        for buttons in ([], [self.el(), self.el()]):
            s = self.sender()
            with patch.object(s, '_safe_click') as click:
                with self.assertRaises(AviWebSendError): s._page_submit(self.page(buttons))
            click.assert_not_called()
        s = self.sender(); driver = self.page([self.el()], popup_after=10 ** 9)
        with patch.object(s, '_safe_click'), patch.object(bridge.time, 'sleep'), patch.object(bridge.time, 'monotonic', side_effect=[0, 0, 61]):
            with self.assertRaises(AviWebSendError) as err: s._page_submit(driver)
        self.assertIn('bước 1', str(err.exception))
    def test_step1_confirms_yes_prompt(self):
        s = self.sender(); yes = self.el('Yes'); driver = self.page([self.el()], popup_after=2, yes=[yes])
        with patch.object(s, '_safe_click'), patch.object(bridge.time, 'sleep'): s._page_submit(driver)
        yes.click.assert_called_once()
    def test_manual_step1_is_never_clicked_by_code(self):
        s = self.sender(manual=True); button = self.el(); driver = self.page([button]); driver.execute_script.side_effect = [None, 1]
        with patch.object(s, '_verify_bound'), patch.object(bridge.time, 'sleep'): s._page_submit(driver)
        button.click.assert_not_called()
    def test_final_submit_is_the_popup_button_not_the_page_button(self):
        s = self.sender(); s._final_stage = True; s.form_token = ('fplchg', '18874112')
        page_btn, popup_btn, window = self.el(), self.el(), self.el('')
        window.find_elements.return_value = [popup_btn]
        driver = Mock(current_url=CH_URL); driver.find_elements.return_value = [window]; driver.execute_script.return_value = False
        with patch.object(s, '_verify_bound'): s._safe_click(driver, page_btn)
        page_btn.click.assert_not_called(); popup_btn.click.assert_called_once()
        for inside in ([], [self.el(), self.el()]):
            window.find_elements.return_value = inside; page_btn.reset_mock()
            with patch.object(s, '_verify_bound'):
                with self.assertRaises(AviWebSendError): s._safe_click(driver, page_btn)
            page_btn.click.assert_not_called()


if __name__ == '__main__':
    unittest.main()
