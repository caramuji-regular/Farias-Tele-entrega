import { createContext, useCallback, useContext, useState } from 'react';
import Modal from './Modal';

// confirmar({ titulo, texto, acao: 'Excluir', perigo: true }) -> Promise<boolean>
const Ctx = createContext(async () => false);
export const useConfirmar = () => useContext(Ctx);

export function ConfirmarProvider({ children }) {
  const [pedido, setPedido] = useState(null);
  const confirmar = useCallback((opcoes) => new Promise((resolve) => setPedido({ ...opcoes, resolve })), []);
  const responder = (v) => { pedido?.resolve(v); setPedido(null); };
  return (
    <Ctx.Provider value={confirmar}>
      {children}
      {pedido && (
        <Modal titulo={pedido.titulo || 'Confirmar ação'} fechar={() => responder(false)} largura={440}
          rodape={<>
            <button className="btn btn-sec" onClick={() => responder(false)}>{pedido.cancelar || 'Cancelar'}</button>
            <button className={`btn ${pedido.perigo ? 'btn-perigo' : 'btn-primario'}`} onClick={() => responder(true)} autoFocus>{pedido.acao || 'Confirmar'}</button>
          </>}>
          <p className="confirmar-texto">{pedido.texto}</p>
        </Modal>)}
    </Ctx.Provider>
  );
}
