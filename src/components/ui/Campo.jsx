import { useId } from 'react';

// Campo de formulário com rótulo, ajuda e erro ligados por aria.
export default function Campo({ rotulo, erro, ajuda, children, className = '', opcional }) {
  const id = useId();
  const filho = typeof children === 'function' ? children({ id, 'aria-invalid': !!erro || undefined, 'aria-describedby': `${id}-a` }) : children;
  return (
    <div className={`campo ${erro ? 'campo-erro' : ''} ${className}`}>
      {rotulo && <label htmlFor={id}>{rotulo}{opcional && <span className="opcional"> (opcional)</span>}</label>}
      {filho}
      <span id={`${id}-a`} className={erro ? 'campo-msg-erro' : 'campo-ajuda'} role={erro ? 'alert' : undefined}>{erro || ajuda}</span>
    </div>
  );
}
