import React from 'react';

export default function PageStub({ title = 'Page' }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-xs">
      <h1 className="text-xl font-bold text-slate-800">{title}</h1>
      <p className="text-slate-500 text-sm mt-1">Component initialized. Ready for database integration in upcoming phases.</p>
    </div>
  );
}
