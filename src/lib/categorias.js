import { Bone, Cat, Dog, Pill, Scale, ShowerHead, ToyBrick, Package } from 'lucide-react';

// Ícone por categoria quando a loja ainda não enviou imagem. Casado pelo slug ou pelo nome.
const MAPA = [
  [/gato|felin|cat/, Cat, 'gatos'],
  [/cao|caes|cachorr|dog|canin/, Dog, 'caes'],
  [/quilo|granel|kg/, Scale, 'granel'],
  [/petisc|snack|bifinho/, Bone, 'petiscos'],
  [/acessor|brinqued|coleir/, ToyBrick, 'acessorios'],
  [/higien|banho|cuidad|areia/, ShowerHead, 'higiene'],
  [/medic|remed|farm|vermif/, Pill, 'medicamentos'],
];
export function visualCategoria(c) {
  const alvo = `${c?.slug || ''} ${String(c?.nome || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()}`;
  const m = MAPA.find(([re]) => re.test(alvo));
  return { Icone: m ? m[1] : Package, tom: m ? m[2] : 'outros' };
}

// Monta a árvore (categorias principais com .filhas) a partir da lista plana.
export function arvoreCategorias(lista) {
  const pais = lista.filter((c) => !c.parent_id).sort((a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome, 'pt-BR'));
  return pais.map((p) => ({ ...p, filhas: lista.filter((c) => c.parent_id === p.id).sort((a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome, 'pt-BR')) }));
}
