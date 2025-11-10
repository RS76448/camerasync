import React from "react";

export function PTZControls({ onMove, onStop, onGotoPreset, presets }) {
  const buttonStyle = {
    background: 'rgba(255,255,255,0.1)',
    border: 'none',
    color: 'white',
    width: '40px',
    height: '40px',
    borderRadius: '4px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '16px'
  };

  return (
    <div className="cam360-ptz-controls" style={{
      position: 'absolute',
      top: '16px',
      right: '16px',
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
      background: 'rgba(0,0,0,0.7)',
      padding: '16px',
      borderRadius: '8px',
      backdropFilter: 'blur(4px)'
    }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '4px' }}>
        {/* Top row */}
        <div></div>
        <button 
          style={buttonStyle}
          onMouseDown={() => onMove(0, 1, 0)}
          onMouseUp={onStop}
          onMouseLeave={onStop}
        >
          ⬆️
        </button>
        <div></div>
        
        {/* Middle row */}
        <button 
          style={buttonStyle}
          onMouseDown={() => onMove(-1, 0, 0)}
          onMouseUp={onStop}
          onMouseLeave={onStop}
        >
          ⬅️
        </button>
        <button 
          style={buttonStyle}
          onClick={onStop}
        >
          🏠
        </button>
        <button 
          style={buttonStyle}
          onMouseDown={() => onMove(1, 0, 0)}
          onMouseUp={onStop}
          onMouseLeave={onStop}
        >
          ➡️
        </button>
        
        {/* Bottom row */}
        <div></div>
        <button 
          style={buttonStyle}
          onMouseDown={() => onMove(0, -1, 0)}
          onMouseUp={onStop}
          onMouseLeave={onStop}
        >
          ⬇️
        </button>
        <div></div>
      </div>
      
      {/* Zoom controls */}
      <div style={{ display: 'flex', gap: '4px', marginTop: '8px' }}>
        <button 
          style={buttonStyle}
          onMouseDown={() => onMove(0, 0, 1)}
          onMouseUp={onStop}
          onMouseLeave={onStop}
        >
          ➕
        </button>
        <button 
          style={buttonStyle}
          onMouseDown={() => onMove(0, 0, -1)}
          onMouseUp={onStop}
          onMouseLeave={onStop}
        >
          ➖
        </button>
      </div>
      
      {/* Preset buttons */}
      {presets && presets.length > 0 && (
        <div style={{ marginTop: '8px' }}>
          <div style={{ color: 'white', fontSize: '12px', marginBottom: '4px' }}>Presets</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '4px' }}>
            {presets.slice(0, 4).map(preset => (
              <button
                key={preset.id}
                style={{
                  ...buttonStyle,
                  fontSize: '10px',
                  height: '30px'
                }}
                onClick={() => onGotoPreset(preset)}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
