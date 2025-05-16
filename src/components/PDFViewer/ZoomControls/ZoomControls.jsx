import React from 'react';
import './ZoomControls.css';

const ZoomControls = ({ scale, onZoomIn, onZoomOut, onResetZoom }) => {
  return (
    <div className="zoom-controls">
      <button onClick={onZoomOut} className="zoom-button">
        <span>-</span>
      </button>
      <button onClick={onResetZoom} className="zoom-button">
        {Math.round(scale * 100)}%
      </button>
      <button onClick={onZoomIn} className="zoom-button">
        <span>+</span>
      </button>
    </div>
  );
};

export default ZoomControls; 