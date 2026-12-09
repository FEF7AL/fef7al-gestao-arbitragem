
import { jsPDF } from 'jspdf'

export function gerarRelatorioQuinzenaPDF(dados) {
  const {
    arbitro,
    inicio,
    fim,
    jogos,
    totalRecebido,
    percentual,
    mensalidade,
    totalDevido,
    pago,
    formatarData
  } = dados

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  })

  const largura = doc.internal.pageSize.getWidth()
  const altura = doc.internal.pageSize.getHeight()
  const margem = 14
  const larguraUtil = largura - margem * 2

  const dinheiro = valor =>
    Number(valor || 0).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    })

  const limparTexto = valor =>
    String(valor || '').replace(/[\r\n]+/g, ' ').trim()

  let y = 38

  function cabecalho() {
    doc.setFillColor(176, 25, 35)
    doc.rect(0, 0, largura, 28, 'F')

    doc.setTextColor(255, 255, 255)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(18)
    doc.text('FEF7AL', margem, 12)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.text(
      'FEDERAÇÃO ESTADUAL DE FUTEBOL 7 DE ALAGOAS',
      margem,
      19
    )
    doc.text(
      'RELATÓRIO INDIVIDUAL DE ARBITRAGEM',
      largura - margem,
      19,
      { align: 'right' }
    )

    doc.setTextColor(35, 35, 35)
  }

  function rodape() {
    const pagina = doc.internal.getNumberOfPages()

    doc.setDrawColor(210, 210, 210)
    doc.line(margem, altura - 12, largura - margem, altura - 12)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(100, 100, 100)

    doc.text(
      'FEF7AL - Sistema de Gestão de Arbitragem',
      margem,
      altura - 7
    )

    doc.text(
      'Página ' + pagina,
      largura - margem,
      altura - 7,
      { align: 'right' }
    )
  }

  function novaPagina() {
    rodape()
    doc.addPage()
    cabecalho()
    y = 38
  }

  cabecalho()

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(15)
  doc.text('Fechamento quinzenal do árbitro', margem, y)
  y += 9

  doc.setFontSize(10)
  doc.text('Árbitro:', margem, y)

  doc.setFont('helvetica', 'normal')
  doc.text(limparTexto(arbitro), margem + 18, y)
  y += 6

  doc.setFont('helvetica', 'bold')
  doc.text('Período:', margem, y)

  doc.setFont('helvetica', 'normal')
  doc.text(
    formatarData(inicio) + ' até ' + formatarData(fim),
    margem + 18,
    y
  )
  y += 10

  // Quadro de resumo financeiro
  doc.setFillColor(246, 247, 249)
  doc.roundedRect(margem, y - 4, larguraUtil, 31, 2, 2, 'F')

  const metade = larguraUtil / 2

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(90, 90, 90)

  doc.text('JOGOS REALIZADOS', margem + 5, y + 3)
  doc.text('TOTAL RECEBIDO', margem + metade + 5, y + 3)
  doc.text('10% DA TAXA', margem + 5, y + 15)
  doc.text('MENSALIDADE', margem + metade + 5, y + 15)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.setTextColor(30, 30, 30)

  doc.text(String(jogos.length), margem + 5, y + 10)
  doc.text(dinheiro(totalRecebido), margem + metade + 5, y + 10)
  doc.text(dinheiro(percentual), margem + 5, y + 22)
  doc.text(dinheiro(mensalidade), margem + metade + 5, y + 22)

  y += 36

  // Total devido
  doc.setFillColor(255, 244, 225)
  doc.roundedRect(margem, y - 3, larguraUtil, 15, 2, 2, 'F')

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.setTextColor(70, 50, 20)
  doc.text('TOTAL A PAGAR À FEF7AL', margem + 5, y + 3)

  doc.setFontSize(13)
  doc.text(
    dinheiro(totalDevido),
    largura - margem - 5,
    y + 6,
    { align: 'right' }
  )

  y += 20

  doc.setFontSize(9)
  doc.setTextColor(40, 40, 40)
  doc.setFont('helvetica', 'bold')
  doc.text(
    'Situação do pagamento: ' + (pago ? 'PAGO' : 'PENDENTE'),
    margem,
    y
  )

  y += 10

  doc.setFontSize(11)
  doc.text('Detalhamento dos jogos', margem, y)
  y += 7

  const colunas = [
    { titulo: 'Data / hora', x: margem, largura: 25 },
    { titulo: 'Competição / confronto', x: margem + 27, largura: 67 },
    { titulo: 'Local', x: margem + 96, largura: 43 },
    { titulo: 'Recebido', x: margem + 141, largura: larguraUtil - 141 }
  ]

  function cabecalhoTabela() {
    doc.setFillColor(45, 45, 45)
    doc.rect(margem, y - 4, larguraUtil, 9, 'F')

    doc.setTextColor(255, 255, 255)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8)

    colunas.forEach(coluna => {
      doc.text(coluna.titulo, coluna.x + 2, y + 2)
    })

    doc.setTextColor(35, 35, 35)
    y += 9
  }

  cabecalhoTabela()

  if (jogos.length === 0) {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.text(
      'Nenhum jogo encontrado nesta quinzena.',
      margem + 2,
      y + 5
    )
    y += 12
  } else {
    jogos.forEach((item, indice) => {
      const jogo = item.jogo || {}

      const conteudos = [
        formatarData(jogo.data_jogo) + '\n' +
          limparTexto(jogo.horario),

        limparTexto(jogo.competicao || 'Competição não informada') +
          '\n' +
          limparTexto(
            (jogo.equipe_a || '') + ' x ' + (jogo.equipe_b || '')
          ),

        limparTexto(jogo.local_jogo || 'Não informado'),

        dinheiro(item.valor_recebido)
      ]

      const linhas = conteudos.map((conteudo, i) =>
        doc.splitTextToSize(
          conteudo,
          colunas[i].largura - 4
        )
      )

      const maiorNumeroLinhas = Math.max(
        ...linhas.map(linha => linha.length)
      )

      const alturaLinha = Math.max(
        10,
        maiorNumeroLinhas * 4 + 4
      )

      if (y + alturaLinha > altura - 22) {
        novaPagina()
        cabecalhoTabela()
      }

      if (indice % 2 === 0) {
        doc.setFillColor(247, 248, 250)
        doc.rect(
          margem,
          y - 4,
          larguraUtil,
          alturaLinha,
          'F'
        )
      }

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8)
      doc.setTextColor(35, 35, 35)

      linhas.forEach((linha, i) => {
        doc.text(linha, colunas[i].x + 2, y + 1)
      })

      y += alturaLinha

      const observacoes = [
        item.observacoes,
        jogo.observacoes
      ].filter(Boolean).join(' - ')

      if (observacoes) {
        const linhasObs = doc.splitTextToSize(
          'Observações: ' + limparTexto(observacoes),
          larguraUtil - 5
        )

        const alturaObs = linhasObs.length * 4 + 3

        if (y + alturaObs > altura - 22) {
          novaPagina()
        }

        doc.setFontSize(7)
        doc.setTextColor(100, 100, 100)
        doc.text(linhasObs, margem + 3, y)
        y += alturaObs
      }

      doc.setDrawColor(225, 225, 225)
      doc.line(margem, y, largura - margem, y)
      y += 2
    })
  }

  // Resumo final
  if (y > altura - 30) {
    novaPagina()
  }

  y += 4

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9)
  doc.text('Resumo do fechamento', margem, y)
  y += 6

  doc.setFont('helvetica', 'normal')
  doc.text(
    'Total de jogos: ' + jogos.length,
    margem,
    y
  )

  doc.text(
    'Total recebido: ' + dinheiro(totalRecebido),
    margem + 55,
    y
  )

  y += 5

  doc.text(
    'Taxa percentual: ' + dinheiro(percentual),
    margem,
    y
  )

  doc.text(
    'Mensalidade: ' + dinheiro(mensalidade),
    margem + 55,
    y
  )

  rodape()

  const nomeSeguro = limparTexto(arbitro)
    .replace(/[^a-z0-9]+/gi, '_')

  const nomeArquivo =
    'FEF7AL_Relatorio_' +
    nomeSeguro +
    '_' +
    inicio +
    '_a_' +
    fim +
    '.pdf'

  doc.save(nomeArquivo)
}
