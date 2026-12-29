import React from 'react';

interface FotoVlakProps {
  fotoData?: string | null;
  className?: string;
  alt?: string;
}

export function FotoVlak({ fotoData, className = '', alt = 'Receptfoto' }: FotoVlakProps) {
  const style = { backgroundColor: '#F2EFEB' };

  if (fotoData) {
    return (
      <div className={`overflow-hidden ${className}`} style={style}>
        <img
          src={fotoData}
          alt={alt}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div className={`flex items-center justify-center ${className}`} style={style}>
      <span className="text-[10px] tracking-widest uppercase font-montserrat" style={{ color: '#8C8782' }}>
        foto
      </span>
    </div>
  );
}
