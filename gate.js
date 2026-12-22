// Same casual browser-side view gate used by the existing client reports.
// This is not access control: page data and credentials are included in source.
(function(){
  const GATE_ID='solorm';
  const GATE_PW='orm2026';
  window.gateTryLogin=function(event){
    if(event)event.preventDefault();
    const id=document.getElementById('gate-id').value;
    const pw=document.getElementById('gate-pw').value;
    if(id===GATE_ID&&pw===GATE_PW){
      sessionStorage.setItem('shinhan_report_unlocked','1');
      document.getElementById('gate-overlay').style.display='none';
      return false;
    }
    document.getElementById('gate-error').textContent='아이디 또는 비밀번호를 확인해 주세요.';
    return false;
  };
  if(sessionStorage.getItem('shinhan_report_unlocked')==='1')document.getElementById('gate-overlay').style.display='none';
})();
