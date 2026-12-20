import { HeartHandshake, MousePointerClick, PackageSearch, Truck } from 'lucide-react';

// Benefícios genéricos e verdadeiros para qualquer pedido. Nada de prazos ou condições não confirmados.
const ITENS = [
  [MousePointerClick, 'Praticidade na compra', 'Monte o pedido pelo site em poucos minutos, de onde estiver.'],
  [HeartHandshake, 'Atendimento personalizado', 'Fale com a equipe para tirar dúvidas e escolher o produto certo.'],
  [Truck, 'Tele-entrega', 'Receba em casa, nas cidades e horários atendidos pela loja.'],
  [PackageSearch, 'Variedade de produtos', 'Rações, petiscos, acessórios e cuidados em um só lugar.'],
];
export default function Diferenciais() {
  return (
    <section className="diferenciais" aria-label="Por que comprar com a gente">
      {ITENS.map(([I, t, d]) => (
        <div className="dif" key={t}><span className="dif-ico"><I size={24} aria-hidden /></span><div><h3>{t}</h3><p>{d}</p></div></div>
      ))}
    </section>
  );
}
