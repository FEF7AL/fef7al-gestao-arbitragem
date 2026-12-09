
import { jsPDF } from 'jspdf';

export function gerarRelatorioQuinzenaPDF(dados) {
  const {
    arbitro,
    inicio,
    fim,
    jogos = [],
    totalRecebido = 0,
    percentual = 0,
    mensalidade = 0,
    totalDevido = 0,
    pago = false,
    formatarData
  } = dados;

  const pdf = new jsPDF('p', 'mm', 'a4');

  const azul = [20, 45, 85];
  const cinza = [90, 90, 90];
  const margem = 14;
  const largura = 182;
  let y = 15;

  const dinheiro = valor =>
    Number(valor || 0).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    });

  const dataBR = valor => {
    if (!valor) return '';
    if (formatarData) return formatarData(valor);

    const partes = String(valor).split('-');

    return partes.length === 3
      ? `${partes[2]}/${partes[1]}/${partes[0]}`
      : String(valor);
  };

  const texto = valor =>
    valor === null || valor === undefined || valor === ''
      ? '-'
      : String(valor);

  const novaPaginaSeNecessario = altura => {
    if (y + altura > 275) {
      pdf.addPage();
      y = 18;
    }
  };

  const linha = (rotulo, valor, x = margem, larguraTexto = 180) => {
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9);
    pdf.text(rotulo, x, y);

    pdf.setFont('helvetica', 'normal');
    pdf.text(texto(valor), x + larguraTexto, y, {
      align: 'right'
    });

    y += 6;
  };

  // CABEÇALHO
  pdf.setFillColor(...azul);
  pdf.rect(0, 0, 210, 34, 'F');

  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(19);
  pdf.text('FEF7AL', margem, 15);

  pdf.setFontSize(10);
  pdf.text(
    'FEDERAÇÃO ESTADUAL DE FUTEBOL 7 DE ALAGOAS',
    margem,
    22
  );

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);
  pdf.text('RELATÓRIO INDIVIDUAL DE ARBITRAGEM', margem, 28);

  y = 44;
  pdf.setTextColor(20, 20, 20);

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(13);
  pdf.text('FECHAMENTO QUINZENAL', margem, y);
  y += 10;

  pdf.setFontSize(10);
  pdf.text('Árbitro:', margem, y);

  pdf.setFont('helvetica', 'normal');
  pdf.text(texto(arbitro), 35, y);
  y += 7;

  pdf.setFont('helvetica', 'bold');
  pdf.text('Período:', margem, y);

  pdf.setFont('helvetica', 'normal');
  pdf.text(`${dataBR(inicio)} até ${dataBR(fim)}`, 35, y);
  y += 12;

  // RESUMO FINANCEIRO
  pdf.setFillColor(240, 243, 248);
  pdf.roundedRect(margem, y - 5, largura, 47, 2, 2, 'F');

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(11);
  pdf.text('RESUMO FINANCEIRO', margem + 4, y + 2);
  y += 11;

  pdf.setFontSize(9);
  linha('Quantidade de jogos:', jogos.length);
  linha('Total recebido pelo árbitro:', dinheiro(totalRecebido));
  linha('Percentual da entidade:', dinheiro(percentual));
  linha('Mensalidade:', dinheiro(mensalidade));

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(10);

  pdf.text('TOTAL DEVIDO:', margem + 4, y + 2);
  pdf.text(dinheiro(totalDevido), margem + largura - 4, y + 2, {
    align: 'right'
  });

  y += 12;

  pdf.setFontSize(10);
  pdf.setTextColor(...(pago ? [20, 120, 60] : [180, 50, 40]));
  pdf.setFont('helvetica', 'bold');

  pdf.text(
    pago ? 'SITUAÇÃO: PAGO' : 'SITUAÇÃO: PENDENTE',
    margem + 4,
    y
  );

  pdf.setTextColor(20, 20, 20);
  y += 13;

  // RELAÇÃO DOS JOGOS
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(12);
  pdf.text('RELAÇÃO DOS JOGOS', margem, y);
  y += 8;

  const cabecalhoTabela = () => {
    pdf.setFillColor(...azul);
    pdf.rect(margem, y - 5, largura, 9, 'F');

    pdf.setTextColor(255, 255, 255);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8);

    pdf.text('DATA / HORÁRIO', margem + 2, y);
    pdf.text('COMPETIÇÃO / EQUIPES / LOCAL', margem + 48, y);

    pdf.text('VALOR', margem + largura - 2, y, {
      align: 'right'
    });

    y += 9;
    pdf.setTextColor(20, 20, 20);
  };

  cabecalhoTabela();

  if (!jogos.length) {
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.text('Nenhum jogo encontrado neste período.', margem + 2, y + 3);
    y += 10;
  }

  jogos.forEach((item, indice) => {
    const jogo = item.jogo || item;

    const data = dataBR(jogo.data_jogo || item.data_jogo);
    const horario = texto(jogo.horario || item.horario);

    const competicao = texto(
      jogo.competicao || item.competicao
    );

    const equipes =
      `${texto(jogo.equipe_a || item.equipe_a)} x ` +
      `${texto(jogo.equipe_b || item.equipe_b)}`;

    const local = texto(
      jogo.local_jogo ||
      jogo.local_do_jogo ||
      item.local_jogo ||
      item.local_do_jogo
    );

    const valor = dinheiro(item.valor_recebido);

    const detalhes = [
      competicao,
      equipes,
      `Local: ${local}`
    ];

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);

    const linhasDetalhes = [];

    detalhes.forEach(parte => {
      pdf.splitTextToSize(parte, 112).forEach(l => {
        linhasDetalhes.push(l);
      });
    });

    const altura = Math.max(11, linhasDetalhes.length * 4 + 4);

    novaPaginaSeNecessario(altura + 8);

    if (y === 18) {
      cabecalhoTabela();
    }

    if (indice % 2 === 0) {
      pdf.setFillColor(246, 247, 249);
      pdf.rect(margem, y - 5, largura, altura, 'F');
    }

    pdf.setFont('helvetica', 'bold');
    pdf.text(data, margem + 2, y);

    pdf.setFont('helvetica', 'normal');
    pdf.text(horario, margem + 2, y + 4);

    pdf.text(linhasDetalhes, margem + 48, y);

    pdf.setFont('helvetica', 'bold');
    pdf.text(valor, margem + largura - 2, y, {
      align: 'right'
    });

    y += altura;

    pdf.setDrawColor(220, 220, 220);
    pdf.line(margem, y, margem + largura, y);

    y += 3;
  });

  novaPaginaSeNecessario(25);

  y += 5;

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(10);

  pdf.text('TOTAL DE JOGOS: ' + jogos.length, margem, y);

  pdf.text(
    'TOTAL RECEBIDO: ' + dinheiro(totalRecebido),
    margem + largura,
    y,
    { align: 'right' }
  );

  // RODAPÉ E NUMERAÇÃO
  const paginas = pdf.getNumberOfPages();

  for (let pagina = 1; pagina <= paginas; pagina++) {
    pdf.setPage(pagina);

    pdf.setDrawColor(190, 190, 190);
    pdf.line(margem, 285, 210 - margem, 285);

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(...cinza);

    pdf.text('FEF7AL - Relatório de Arbitragem', margem, 290);

    pdf.text(
      `Página ${pagina} de ${paginas}`,
      210 - margem,
      290,
      { align: 'right' }
    );
  }

  const nomeArquivo = String(arbitro || 'arbitro')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]/g, '_');

  pdf.save(
    `FEF7AL_Relatorio_${nomeArquivo}_${inicio}_a_${fim}.pdf`
  );
}
