import { Component } from 'react';
import { AlertTriangle } from 'lucide-react';

// Evita tela branca: se uma página quebrar, mostra uma mensagem e permite tentar de novo.
export default class ErroBoundary extends Component {
  state = { erro: false };
  static getDerivedStateFromError() { return { erro: true }; }
  componentDidCatch(e) { console.error('Erro de tela:', e); }
  render() {
    if (!this.state.erro) return this.props.children;
    return (
      <div className="erro-bloco" role="alert" style={{ margin: '3rem auto', maxWidth: 520 }}>
        <AlertTriangle size={24} aria-hidden />
        <p>Algo deu errado ao mostrar esta página.</p>
        <button className="btn btn-sec btn-pq" onClick={() => this.setState({ erro: false })}>Tentar de novo</button>
      </div>
    );
  }
}
