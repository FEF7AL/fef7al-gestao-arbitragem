
import { jsPDF } from 'jspdf';

export function gerarRelatorioColetivoPDF({ periodo, linhas = [] }) {
  const pdf = new jsPDF('l', 'mm', 'a4');
  const azul = [20, 45, 85];
  const margem = 12;

  const dinheiro = valor =>
    Number(valor || 0).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    });

  const totalJogos = linhas.reduce((s, x) => s + Number(x.totalJogos || 0), 0);
  const totalRecebido = linhas.reduce((s, x) => s + Number(x.totalRecebido || 0), 0);
  const totalTaxa = linhas.reduce((s, x) => s + Number(x.percentual || 0), 0);
  const totalMensalidade = linhas.reduce((s, x) => s + Number(x.mensalidade || 0), 0);
  const totalDevido = linhas.reduce((s, x) => s + Number(x.totalDevido || 0), 0);
  const totalPago = linhas.reduce(
    (s, x) => s + (x.pago ? Number(x.totalDevido || 0) : 0),
    0
  );
  const totalPendente = totalDevido - totalPago;

  const cabecalho = () => {
    pdf.setFillColor(...azul);
    pdf.rect(0, 0, 297, 29, 'F');
    pdf.setTextColor(255, 255, 255);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(18);
    pdf.text('FEF7AL', margem, 12);
    pdf.setFontSize(9);
    pdf.text('FEDERACAO ESTADUAL DE FUTEBOL 7 DE ALAGOAS', margem, 19);
    pdf.setFont('helvetica', 'normal');
    pdf.text('RELATORIO COLETIVO DE ARBITRAGEM - FECHAMENTO QUINZENAL', margem, 25);
    pdf.setTextColor(20, 20, 20);
  };

  let y = 38;
  cabecalho();

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(11);
  pdf.text(`Periodo: ${periodo.inicioBR} ate ${periodo.fimBR}`, margem, y);
  y += 9;

  pdf.setFillColor(240, 243, 248);
  pdf.roundedRect(margem, y - 5, 273, 20, 2, 2, 'F');
  pdf.setFontSize(8);
  pdf.text(`Arbitros: ${linhas.length}`, margem + 4, y + 1);
  pdf.text(`Jogos: ${totalJogos}`, margem + 48, y + 1);
  pdf.text(`Recebido: ${dinheiro(totalRecebido)}`, margem + 82, y + 1);
  pdf.text(`Devido a FEF7AL: ${dinheiro(totalDevido)}`, margem + 145, y + 1);
  pdf.text(`Pago: ${dinheiro(totalPago)}`, margem + 207, y + 1);
  pdf.text(`Pendente: ${dinheiro(totalPendente)}`, margem + 242, y + 1);
  y += 23;

  const colunas = [
    { titulo: 'ARBITRO', x: margem + 2 },
    { titulo: 'JOGOS', x: 91 },
    { titulo: 'RECEBIDO', x: 111 },
    { titulo: '10%', x: 151 },
    { titulo: 'MENSAL.', x: 177 },
    { titulo: 'DEVIDO', x: 207 },
    { titulo: 'SITUACAO', x: 239 }
  ];

  const desenharTabela = () => {
    pdf.setFillColor(...azul);
    pdf.rect(margem, y - 5, 273, 9, 'F');
    pdf.setTextColor(255, 255, 255);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8);
    colunas.forEach(c => pdf.text(c.titulo, c.x, y));
    y += 9;
    pdf.setTextColor(20, 20, 20);
  };

  desenharTabela();

  linhas.forEach((item, i) => {
    if (y > 185) {
      pdf.addPage();
      y = 18;
      desenharTabela();
    }

    if (i % 2 === 0) {
      pdf.setFillColor(246, 247, 249);
      pdf.rect(margem, y - 5, 273, 8, 'F');
    }

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.text(String(item.arbitro?.nome || '').slice(0, 36), margem + 2, y);
    pdf.text(String(item.totalJogos || 0), 91, y);
    pdf.text(dinheiro(item.totalRecebido), 111, y);
    pdf.text(dinheiro(item.percentual), 151, y);
    pdf.text(dinheiro(item.mensalidade), 177, y);
    pdf.text(dinheiro(item.totalDevido), 207, y);

    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(...(item.pago ? [20, 120, 60] : [180, 50, 40]));
    pdf.text(item.pago ? 'PAGO' : 'PENDENTE', 239, y);
    pdf.setTextColor(20, 20, 20);
    y += 8;
  });

  if (y > 180) {
    pdf.addPage();
    y = 20;
  } else {
    y += 5;
  }

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8);
  pdf.text('TOTAIS', margem + 2, y);
  pdf.text(String(totalJogos), 91, y);
  pdf.text(dinheiro(totalRecebido), 111, y);
  pdf.text(dinheiro(totalTaxa), 151, y);
  pdf.text(dinheiro(totalMensalidade), 177, y);
  pdf.text(dinheiro(totalDevido), 207, y);

  y += 9;
  pdf.text(`TOTAL PAGO: ${dinheiro(totalPago)}`, margem, y);
  pdf.text(`TOTAL PENDENTE: ${dinheiro(totalPendente)}`, margem + 90, y);

  const paginas = pdf.getNumberOfPages();

  for (let p = 1; p <= paginas; p++) {
    pdf.setPage(p);
    pdf.setDrawColor(190, 190, 190);
    pdf.line(margem, 200, 285, 200);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(90, 90, 90);
    pdf.text('FEF7AL - Relatorio Coletivo de Arbitragem', margem, 205);
    pdf.text(`Pagina ${p} de ${paginas}`, 285, 205, { align: 'right' });
  }

  pdf.save(
    `FEF7AL_Relatorio_Coletivo_${periodo.inicio}_a_${periodo.fim}.pdf`
  );
}
