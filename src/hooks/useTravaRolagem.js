import { useEffect } from 'react';
// Trava a rolagem da página enquanto um painel/modal está aberto e fecha com Esc.
export function useTravaRolagem(ativo, aoFechar) {
  useEffect(() => {
    if (!ativo) return undefined;
    const tecla = (e) => e.key === 'Escape' && aoFechar?.();
    const antes = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', tecla);
    return () => { document.body.style.overflow = antes; document.removeEventListener('keydown', tecla); };
  }, [ativo, aoFechar]);
}
