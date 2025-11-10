import React from "react";

export function MiniMap({ video, yaw, pitch, fov, position, size, onJump }) {
  const positionStyles = {
    tl: { top: '16px', left: '16px' },
    tr: { top: '16px', right: '16px' },
    bl: { bottom: '16px', left: '16px' },
    br: { bottom: '16px', right: '16px' }
  };

  const handleClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    
    // Convert click position to yaw/pitch
    const newYaw = (x - 0.5) * 360;
    const newPitch = (0.5 - y) * 180;
    
    onJump(newYaw, newPitch);
  };

  return (
    <div 
      className="cam360-minimap"
      style={{
        position: 'absolute',
        ...positionStyles[position],
        width: `${size}px`,
        height: `${size / 2}px`,
        background: 'rgba(0,0,0,0.7)',
        border: '2px solid rgba(255,255,255,0.3)',
        borderRadius: '8px',
        cursor: 'pointer',
        overflow: 'hidden'
      }}
      onClick={handleClick}
    >
      {/* Simple grid representation */}
      <div style={{
        width: '100%',
        height: '100%',
        background: 'linear-gradient(90deg, transparent 49%, rgba(255,255,255,0.2) 50%, transparent 51%), linear-gradient(0deg, transparent 49%, rgba(255,255,255,0.2) 50%, transparent 51%)',
        position: 'relative'
      }}>
        {/* View indicator */}
        <div style={{
          position: 'absolute',
          left: `${((yaw % 360 + 360) % 360) / 360 * 100}%`,
          top: `${(90 - pitch) / 180 * 100}%`,
          width: '8px',
          height: '8px',
          background: 'red',
          borderRadius: '50%',
          transform: 'translate(-50%, -50%)',
          border: '1px solid white'
        }} />
        
        {/* FOV indicator */}
        <div style={{
          position: 'absolute',
          left: `${((yaw % 360 + 360) % 360) / 360 * 100}%`,
          top: `${(90 - pitch) / 180 * 100}%`,
          width: `${fov / 360 * 100}%`,
          height: `${fov / 180 * 100}%`,
          border: '1px solid rgba(255,0,0,0.5)',
          borderRadius: '50%',
          transform: 'translate(-50%, -50%)',
          pointerEvents: 'none'
        }} />
      </div>
      
      <div style={{
        position: 'absolute',
        bottom: '2px',
        left: '4px',
        color: 'white',
        fontSize: '10px'
      }}>
        Map
      </div>
    </div>
  );
}
