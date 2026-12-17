import {Trial} from '../dashboard/SkillMap';
import React from 'react';
import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { api } from '../../workspace/api';
import DeskBackdrop from '../../workspace/DeskBackdrop';
import { ThemeSwitch } from '../../shared/Theme';
import Academy from './Academy';
import '../../layouts/desk.css';

export default function Sample() {
  const [path, setPath] = useState(),
    [error, setError] = useState('');
  useEffect(() => {
    api('/notebooks/templates/graphs')
      .then(setPath)
      .catch((e) => setError(e.message));
  }, []);
  return (
    <div className="academic feature-dashboard">
      <DeskBackdrop />
      <header>
        <Link to="/" className="brand">
          <img src="/prism.svg" alt="" />
          prism.
        </Link>
        <Link to="/workspace">Sign in to save progress ↗</Link>
        <ThemeSwitch compact />
      </header>
      <div className="desk unified">
        <main>
          <p>Starter Academy / Read-only preview</p>
          <h1>Graph Algorithms</h1>
          <Trial/>
          {error && (
            <p role="alert">
              {error} <button onClick={() => location.reload()}>Retry</button>
            </p>
          )}
          {path && <Academy state={{ path }} initial={{}} />}
        </main>
      </div>
    </div>
  );
}
