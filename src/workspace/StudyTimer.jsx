import React, { useEffect, useState } from 'react';
import { History, Pause, Play, RotateCcw, Timer } from 'lucide-react';
import './timer.css';

const modes = {Focus:25, 'Short break':5, 'Long break':15, Countdown:10, Stopwatch:0};
function fresh(mode) {
  return {mode, minutes:modes[mode], elapsed:0, started:null};
}

export default function StudyTimer({account,state,act}) {
  const key='prism.timer.'+account;
  const [timer,setTimer]=useState(()=>{
    try {const value=JSON.parse(localStorage.getItem(key));if(value && Object.hasOwn(modes,value.mode))return value;} catch {}
    return fresh('Focus');
  });
  const [now,setNow]=useState(Date.now);
  useEffect(()=>{try {localStorage.setItem(key,JSON.stringify(timer));} catch {}},[key,timer]);
  useEffect(()=>{
    if(timer.started===null)return;
    const interval=setInterval(()=>setNow(Date.now()),200);
    return ()=>clearInterval(interval);
  },[timer.started]);
  const elapsed=timer.elapsed+(timer.started===null?0:Math.max(0,now-timer.started));
  const stopwatch=timer.mode==='Stopwatch';
  const duration=timer.minutes*60000;
  const finished=!stopwatch && elapsed>=duration;
  useEffect(()=>{
    if(finished && timer.started!==null){
      if(timer.mode==='Focus')act({action:'focus',answer:Math.floor((duration-timer.elapsed)/1000),key:String(timer.started)})
      setTimer(t=>({...t,elapsed:duration,started:null}));
    }
  },[finished,timer.started,duration]);
  const seconds=stopwatch?Math.floor(elapsed/1000):Math.ceil(Math.max(0,duration-elapsed)/1000);
  function toggle(){
    const time=Date.now();setNow(time);
    if(timer.started&&['Focus','Stopwatch'].includes(timer.mode)&&time-timer.started>=1000){
      act({action:'focus',answer:Math.min(14400,Math.floor((time-timer.started)/1000)),key:String(timer.started)})
    }
    setTimer(t=>t.started===null?{...t,started:time,elapsed:finished?0:t.elapsed}:{...t,started:null,elapsed:t.elapsed+Math.max(0,time-t.started)});
  }
  const running = timer.started !== null;
  const sessions = Object.entries(state.sessions || {}).sort((a, b) => b[1].time - a[1].time);
  return (
    <section className="study-clock">
      <div className="clock-settings">
        <h2><Timer aria-hidden="true" /> Study timer</h2>
        <div className="clock-fields">
          <label>
            Timer mode
            <select value={timer.mode} onChange={e => setTimer(fresh(e.target.value))}>
              {Object.keys(modes).map(m => <option key={m}>{m}</option>)}
            </select>
          </label>
          {timer.mode === 'Countdown' && (
            <label>
              Minutes
              <input type="number" min="1" max="240" value={timer.minutes} onChange={e =>
                setTimer({ ...fresh('Countdown'), minutes: Math.max(1, Math.min(240, Number(e.target.value))) })
              } />
            </label>
          )}
        </div>
      </div>
      <div className="clock-stage">
        <div className="clock-face" role="timer">
          {String(Math.floor(seconds / 60)).padStart(2, '0')}:{String(seconds % 60).padStart(2, '0')}
        </div>
        {!stopwatch && (
          <div className="clock-track" aria-hidden="true">
            <div style={{ transform: 'scaleX(' + Math.min(1, elapsed / duration) + ')' }} />
          </div>
        )}
        <div className="clock-controls">
          <button className="action" onClick={toggle}>
            {running ? <Pause size={17} /> : <Play size={17} />}
            {running ? 'Pause' : finished ? 'Restart' : timer.elapsed ? 'Resume' : 'Start'}
          </button>
          <button className="secondary" onClick={() => setTimer({ ...timer, elapsed: 0, started: null })}>
            <RotateCcw size={17} /> Reset
          </button>
        </div>
        <span role="status">{finished ? 'Session complete.' : ''}</span>
      </div>
      <div className="clock-history">
        <h3><History size={18} /> Focus history</h3>
        {sessions.length === 0 && <p>Saved focus and stopwatch sessions will appear here.</p>}
        {sessions.map(([id, session]) => (
          <p key={id}>{new Date(session.time * 1000).toLocaleString()} · {session.seconds}s</p>
        ))}
      </div>
    </section>
  );
}
