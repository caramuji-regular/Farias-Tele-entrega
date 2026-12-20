import { AlertTriangle, PackageOpen } from 'lucide-react';

export const Spinner = ({ rotulo = 'Carregando…' }) => <div className="carregando" role="status"><span className="spinner" aria-hidden />{rotulo}</div>;

export function Vazio({ icone: Icone = PackageOpen, titulo, texto, children }) {
  return (
    <div className="vazio">
      <span className="vazio-ico"><Icone size={28} aria-hidden /></span>
      {titulo && <h3>{titulo}</h3>}
      {texto && <p>{texto}</p>}
      {children && <div className="vazio-acoes">{children}</div>}
    </div>
  );
}

export function Erro({ texto = 'Não foi possível carregar agora.', tentar }) {
  return (
    <div className="erro-bloco" role="alert">
      <AlertTriangle size={22} aria-hidden />
      <p>{texto}</p>
      {tentar && <button className="btn btn-sec btn-pq" onClick={tentar}>Tentar de novo</button>}
    </div>
  );
}

export const Skeleton = ({ className = '', style }) => <span className={`skeleton ${className}`} style={style} aria-hidden />;

export function GradeSkeleton({ n = 4 }) {
  return (
    <div className="grade-produtos" aria-hidden>
      {Array.from({ length: n }, (_, i) => (
        <div className="card-produto card-skeleton" key={i}>
          <Skeleton className="sk-foto" /><div className="card-info"><Skeleton style={{ width: '40%' }} /><Skeleton style={{ width: '90%', height: 18 }} /><Skeleton style={{ width: '60%' }} /><Skeleton style={{ width: '50%', height: 24 }} /></div>
        </div>))}
    </div>
  );
}
