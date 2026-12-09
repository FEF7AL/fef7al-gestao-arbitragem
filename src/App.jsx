import { gerarRelatorioQuinzenaPDF } from './relatorioPdf'
import { gerarRelatorioColetivoPDF } from './relatorioColetivoPdf'
import { useEffect, useState } from 'react'
import { supabase } from './supabase'

function obterPeriodo(mes, quinzena) {
  const [ano, numeroMes] = mes.split('-').map(Number)
  const ultimoDia = new Date(ano, numeroMes, 0).getDate()

  if (quinzena === '1') {
    return { inicio: `${mes}-01`, fim: `${mes}-15` }
  }

  return {
    inicio: `${mes}-16`,
    fim: `${mes}-${String(ultimoDia).padStart(2, '0')}`
  }
}

function obterMesAtual() {
  const agora = new Date()
  return `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}`
}

export default function App() {
  const [sessao, setSessao] = useState(null)
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [novaSenha, setNovaSenha] = useState('')
  const [confirmarSenha, setConfirmarSenha] = useState('')
  const [nome, setNome] = useState('')
  const [telefone, setTelefone] = useState('')
  const [arbitros, setArbitros] = useState([])
  const [jogos, setJogos] = useState([])
  const [arbitragem, setArbitragem] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [mensagem, setMensagem] = useState('')
  const [modo, setModo] = useState('login')
  const [abaAtiva, setAbaAtiva] = useState('inicio')

  const [dataJogo, setDataJogo] = useState('')
  const [horario, setHorario] = useState('')
  const [competicao, setCompeticao] = useState('')
  const [equipeA, setEquipeA] = useState('')
  const [equipeB, setEquipeB] = useState('')
  const [localJogo, setLocalJogo] = useState('')
  const [observacoesJogo, setObservacoesJogo] = useState('')
  const [jogoEditando, setJogoEditando] = useState(null)
  const [salvandoJogo, setSalvandoJogo] = useState(false)

  const [jogoEscala, setJogoEscala] = useState('')
  const [arbitrosSelecionados, setArbitrosSelecionados] = useState([])
  const [valoresEscala, setValoresEscala] = useState({})
  const [observacoesEscala, setObservacoesEscala] = useState('')
  const [salvandoEscala, setSalvandoEscala] = useState(false)
  const [escalaEditandoId, setEscalaEditandoId] = useState(null)
  const [novoArbitroEscala, setNovoArbitroEscala] = useState('')

  const [arbitroHistorico, setArbitroHistorico] = useState('')
  const [dataInicio, setDataInicio] = useState('')
  const [dataFim, setDataFim] = useState('')

  const [mesHistorico, setMesHistorico] = useState(obterMesAtual())
  const [quinzenaHistorico, setQuinzenaHistorico] = useState('1')
  const [fechamentoHistorico, setFechamentoHistorico] = useState(null)
  const [carregandoFechamentoHistorico, setCarregandoFechamentoHistorico] = useState(false)

  const [mesFinanceiro, setMesFinanceiro] = useState(obterMesAtual())
  const [quinzenaFinanceira, setQuinzenaFinanceira] = useState('1')
  const [fechamentos, setFechamentos] = useState([])
  const [carregandoFechamentos, setCarregandoFechamentos] = useState(false)
  const [salvandoFechamento, setSalvandoFechamento] = useState(false)

  const periodoFinanceiro = obterPeriodo(mesFinanceiro, quinzenaFinanceira)
  const periodoHistorico = obterPeriodo(mesHistorico, quinzenaHistorico)

  useEffect(() => {
    const { data: listener } = supabase.auth.onAuthStateChange(
      (evento, session) => {
        setSessao(session)
        if (evento === 'PASSWORD_RECOVERY') {
          setModo('novaSenha')
          setMensagem('Cadastre sua nova senha.')
        }
      }
    )

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) setMensagem(error.message)
      setSessao(data.session)
      setCarregando(false)
    })

    return () => listener.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (sessao) {
      carregarArbitros()
      carregarJogos()
      carregarArbitragem()
    }
  }, [sessao])

  useEffect(() => {
    if (sessao && abaAtiva === 'financeiro') {
      carregarFechamentos()
    }
  }, [sessao, abaAtiva, periodoFinanceiro.inicio, periodoFinanceiro.fim])

  useEffect(() => {
    async function buscarFechamentoHistorico() {
      setFechamentoHistorico(null)

      if (!sessao || !arbitroHistorico) return

      setCarregandoFechamentoHistorico(true)

      const { data, error } = await supabase
        .from('fechamentos')
        .select('*')
        .eq('arbitro_id', arbitroHistorico)
        .eq('inicio_periodo', periodoHistorico.inicio)
        .eq('fim_periodo', periodoHistorico.fim)
        .maybeSingle()

      setCarregandoFechamentoHistorico(false)

      if (error) {
        setMensagem('Erro ao consultar fechamento do histórico: ' + error.message)
        return
      }

      setFechamentoHistorico(data || null)
    }

    buscarFechamentoHistorico()
  }, [sessao, arbitroHistorico, periodoHistorico.inicio, periodoHistorico.fim])

  async function entrar(e) {
    e.preventDefault()
    setMensagem('')

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password: senha
    })

    if (error) setMensagem('Erro no login: ' + error.message)
  }

  async function recuperarSenha(e) {
    e.preventDefault()
    setMensagem('')

    const { error } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
      { redirectTo: window.location.origin }
    )

    if (error) setMensagem(error.message)
    else setMensagem('E-mail de recuperação enviado. Verifique sua caixa de entrada.')
  }

  async function salvarNovaSenha(e) {
    e.preventDefault()
    setMensagem('')

    if (novaSenha.length < 6) {
      setMensagem('A senha precisa ter pelo menos 6 caracteres.')
      return
    }

    if (novaSenha !== confirmarSenha) {
      setMensagem('As senhas não são iguais.')
      return
    }

    const { error } = await supabase.auth.updateUser({ password: novaSenha })

    if (error) {
      setMensagem('Não foi possível alterar a senha: ' + error.message)
      return
    }

    await supabase.auth.signOut()
    setSessao(null)
    setSenha('')
    setNovaSenha('')
    setConfirmarSenha('')
    setModo('login')
    setMensagem('Senha alterada com sucesso! Entre com sua nova senha.')
  }

  async function carregarArbitros() {
    const { data, error } = await supabase
      .from('arbitros')
      .select('*')
      .order('nome')

    if (error) setMensagem('Erro ao carregar árbitros: ' + error.message)
    else setArbitros(data || [])
  }

  async function carregarJogos() {
    const { data, error } = await supabase
      .from('jogos')
      .select('*')
      .order('data_jogo', { ascending: false })
      .order('horario', { ascending: false })

    if (error) setMensagem('Erro ao carregar jogos: ' + error.message)
    else setJogos(data || [])
  }

  async function carregarArbitragem() {
    const { data, error } = await supabase
      .from('arbitragem_jogos')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) setMensagem('Erro ao carregar escalas: ' + error.message)
    else setArbitragem(data || [])
  }

  async function carregarFechamentos() {
    setCarregandoFechamentos(true)

    const { data, error } = await supabase
      .from('fechamentos')
      .select('*')
      .eq('inicio_periodo', periodoFinanceiro.inicio)
      .eq('fim_periodo', periodoFinanceiro.fim)

    setCarregandoFechamentos(false)

    if (error) {
      setMensagem('Erro ao carregar fechamentos: ' + error.message)
      return
    }

    setFechamentos(data || [])
  }

  function calcularFinanceiro(arbitro) {
    const escalasDoPeriodo = arbitragem.filter(item => {
      if (String(item.arbitro_id) !== String(arbitro.id)) return false

      const jogo = jogos.find(j => String(j.id) === String(item.jogo_id))
      if (!jogo || !jogo.data_jogo) return false

      return jogo.data_jogo >= periodoFinanceiro.inicio &&
        jogo.data_jogo <= periodoFinanceiro.fim
    })

    const totalRecebido = escalasDoPeriodo.reduce(
      (total, item) => total + Number(item.valor_recebido || 0), 0
    )

    const totalJogos = escalasDoPeriodo.length
    const percentual = totalRecebido * 0.10
    const mensalidade = totalRecebido > 0 ? 5 : 0

    const totalDevido = totalRecebido > 0
      ? Math.min(75, Math.max(30, percentual + mensalidade))
      : 30

    const fechamentoSalvo = fechamentos.find(
      item => String(item.arbitro_id) === String(arbitro.id)
    )

    return {
      arbitro,
      totalJogos,
      totalRecebido,
      percentual,
      mensalidade,
      totalDevido,
      fechamentoSalvo
    }
  }

  async function salvarFechamento() {
    setSalvandoFechamento(true)
    setMensagem('')

    for (const arbitro of arbitros) {
      const calculo = calcularFinanceiro(arbitro)

      const dados = {
        arbitro_id: arbitro.id,
        inicio_periodo: periodoFinanceiro.inicio,
        fim_periodo: periodoFinanceiro.fim,
        total_jogos: calculo.totalJogos,
        total_recebido: calculo.totalRecebido,
        percentual: calculo.percentual,
        taxa: calculo.totalDevido,
        mensalidade: calculo.mensalidade,
        total_devido: calculo.totalDevido,
        pago: calculo.fechamentoSalvo?.pago || false,
        observacoes: calculo.fechamentoSalvo?.observacoes || ''
      }

      let resultado

      if (calculo.fechamentoSalvo) {
        resultado = await supabase
          .from('fechamentos')
          .update(dados)
          .eq('id', calculo.fechamentoSalvo.id)
      } else {
        resultado = await supabase
          .from('fechamentos')
          .insert([dados])
      }

      if (resultado.error) {
        setSalvandoFechamento(false)
        setMensagem('Erro ao salvar fechamento: ' + resultado.error.message)
        return
      }
    }

    setSalvandoFechamento(false)
    setMensagem('Fechamento quinzenal salvo com sucesso!')
    await carregarFechamentos()
  }

  async function alterarPagamento(fechamento) {
    const novoStatus = !fechamento.pago

    const { error } = await supabase
      .from('fechamentos')
      .update({ pago: novoStatus })
      .eq('id', fechamento.id)

    if (error) {
      setMensagem('Erro ao atualizar pagamento: ' + error.message)
      return
    }

    setMensagem(novoStatus ? 'Pagamento marcado como realizado.' : 'Pagamento marcado como pendente.')
    await carregarFechamentos()
  }

  async function cadastrarArbitro(e) {
    e.preventDefault()
    setMensagem('')

    const { error } = await supabase.from('arbitros').insert([{
      nome,
      telefone,
      ativo: true
    }])

    if (error) {
      setMensagem('Erro ao cadastrar árbitro: ' + error.message)
    } else {
      setNome('')
      setTelefone('')
      setMensagem('Árbitro cadastrado com sucesso!')
      carregarArbitros()
    }
  }

  function limparFormularioJogo() {
    setDataJogo('')
    setHorario('')
    setCompeticao('')
    setEquipeA('')
    setEquipeB('')
    setLocalJogo('')
    setObservacoesJogo('')
    setJogoEditando(null)
  }

  function prepararEdicaoJogo(jogo) {
    setJogoEditando(jogo)
    setDataJogo(jogo.data_jogo || '')
    setHorario(jogo.horario || '')
    setCompeticao(jogo.competicao || '')
    setEquipeA(jogo.equipe_a || '')
    setEquipeB(jogo.equipe_b || '')
    setLocalJogo(jogo.local_jogo || '')
    setObservacoesJogo(jogo.observacoes || '')
    setAbaAtiva('jogos')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function salvarJogo(e) {
    e.preventDefault()
    setMensagem('')
    setSalvandoJogo(true)

    const dadosJogo = {
      data_jogo: dataJogo,
      horario,
      competicao,
      equipe_a: equipeA.trim(),
      equipe_b: equipeB.trim(),
            local_jogo: localJogo.trim(),
      observacoes: observacoesJogo.trim()
    }

    const resultado = jogoEditando
      ? await supabase.from('jogos').update(dadosJogo).eq('id', jogoEditando.id)
      : await supabase.from('jogos').insert([dadosJogo])

    setSalvandoJogo(false)

    if (resultado.error) {
      setMensagem('Erro ao salvar jogo: ' + resultado.error.message)
      return
    }

    setMensagem(jogoEditando ? 'Jogo atualizado com sucesso!' : 'Jogo cadastrado com sucesso!')
    limparFormularioJogo()
    carregarJogos()
  }

  async function excluirJogo(jogo) {
    const confirmado = window.confirm(
      `Tem certeza que deseja excluir o jogo ${jogo.equipe_a} x ${jogo.equipe_b}?`
    )

    if (!confirmado) return

    const { error } = await supabase.from('jogos').delete().eq('id', jogo.id)

    if (error) {
      setMensagem('Erro ao excluir jogo: ' + error.message)
    } else {
      setMensagem('Jogo excluído com sucesso.')
      if (jogoEditando?.id === jogo.id) limparFormularioJogo()
      carregarJogos()
    }
  }

  function selecionarJogoParaEscala(id) {
    setJogoEscala(id)

    const existentes = arbitragem.filter(
      item => String(item.jogo_id) === String(id)
    )

    setArbitrosSelecionados(existentes.map(item => String(item.arbitro_id)))

    const valores = {}
    existentes.forEach(item => {
      valores[String(item.arbitro_id)] = item.valor_recebido ?? ''
    })

    setValoresEscala(valores)
    setObservacoesEscala('')
  }

  function alternarArbitro(id) {
    const chave = String(id)

    setArbitrosSelecionados(atual =>
      atual.includes(chave)
        ? atual.filter(item => item !== chave)
        : [...atual, chave]
    )
  }

  async function salvarEscala(e) {
    e.preventDefault()
    setMensagem('')

    if (!jogoEscala) {
      setMensagem('Selecione um jogo.')
      return
    }

    if (arbitrosSelecionados.length === 0) {
      setMensagem('Selecione pelo menos um árbitro.')
      return
    }

    for (const id of arbitrosSelecionados) {
      if (
        valoresEscala[id] === '' ||
        valoresEscala[id] === undefined ||
        Number.isNaN(Number(valoresEscala[id])) ||
        Number(valoresEscala[id]) < 0
      ) {
        setMensagem('Informe um valor válido para cada árbitro selecionado.')
        return
      }
    }

    setSalvandoEscala(true)

    for (const id of arbitrosSelecionados) {
      const existente = arbitragem.find(
        item => String(item.jogo_id) === String(jogoEscala) &&
          String(item.arbitro_id) === String(id)
      )

      const dados = {
        jogo_id: jogoEscala,
        arbitro_id: id,
        valor_recebido: Number(valoresEscala[id]),
        observacoes: observacoesEscala.trim()
      }

      const resultado = existente
        ? await supabase.from('arbitragem_jogos').update(dados).eq('id', existente.id)
        : await supabase.from('arbitragem_jogos').insert([dados])

      if (resultado.error) {
        setSalvandoEscala(false)
        setMensagem('Erro ao salvar escala: ' + resultado.error.message)
        return
      }
    }

    setSalvandoEscala(false)
    setMensagem('Escala salva com sucesso!')
    await carregarArbitragem()
    selecionarJogoParaEscala(jogoEscala)
  }

  function iniciarEdicaoEscala(item) {
    setEscalaEditandoId(item.id)
    setNovoArbitroEscala('')
  }

  function cancelarEdicaoEscala() {
    setEscalaEditandoId(null)
    setNovoArbitroEscala('')
  }

  async function salvarTrocaArbitro(item) {
    if (!novoArbitroEscala) {
      setMensagem('Selecione o novo árbitro.')
      return
    }

    if (String(novoArbitroEscala) === String(item.arbitro_id)) {
      setMensagem('Selecione um árbitro diferente do atual.')
      return
    }

    const duplicado = arbitragem.some(
      escala =>
        String(escala.jogo_id) === String(item.jogo_id) &&
        String(escala.arbitro_id) === String(novoArbitroEscala) &&
        String(escala.id) !== String(item.id)
    )

    if (duplicado) {
      setMensagem('Esse árbitro já está escalado neste jogo.')
      return
    }

    setMensagem('')

    const { error } = await supabase
      .from('arbitragem_jogos')
      .update({ arbitro_id: novoArbitroEscala })
      .eq('id', item.id)

    if (error) {
      setMensagem('Erro ao trocar árbitro: ' + error.message)
      return
    }

    setMensagem('Árbitro substituído na escala com sucesso.')
    cancelarEdicaoEscala()
    await carregarArbitragem()
    selecionarJogoParaEscala(jogoEscala)
  }

  async function excluirEscala(item) {
    const arbitro = arbitros.find(a => String(a.id) === String(item.arbitro_id))

    const confirmado = window.confirm(
      `Deseja retirar ${arbitro?.nome || 'este árbitro'} da escala?`
    )

    if (!confirmado) return

    const { error } = await supabase
      .from('arbitragem_jogos')
      .delete()
      .eq('id', item.id)

    if (error) {
      setMensagem('Erro ao retirar árbitro: ' + error.message)
    } else {
      setMensagem('Árbitro retirado da escala.')
      await carregarArbitragem()
      selecionarJogoParaEscala(jogoEscala)
    }
  }

  function formatarData(data) {
    if (!data) return ''
    return new Date(`${data}T00:00:00`).toLocaleDateString('pt-BR')
  }

  function formatarDinheiro(valor) {
    return Number(valor || 0).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    })
  }

  const escalasDoHistorico = arbitragem
    .filter(item => !arbitroHistorico || String(item.arbitro_id) === String(arbitroHistorico))
    .map(item => {
      const jogo = jogos.find(j => String(j.id) === String(item.jogo_id))
      const arbitro = arbitros.find(a => String(a.id) === String(item.arbitro_id))
      return { ...item, jogo, arbitro }
    })
    .filter(item => item.jogo)
    .filter(item => !dataInicio || item.jogo.data_jogo >= dataInicio)
    .filter(item => !dataFim || item.jogo.data_jogo <= dataFim)
    .sort((a, b) => {
      const dataA = `${a.jogo.data_jogo || ''} ${a.jogo.horario || ''}`
      const dataB = `${b.jogo.data_jogo || ''} ${b.jogo.horario || ''}`
      return dataB.localeCompare(dataA)
    })

  const totalHistorico = escalasDoHistorico.reduce(
    (total, item) => total + Number(item.valor_recebido || 0), 0
  )

  const jogosDaQuinzena = arbitragem
    .filter(item => String(item.arbitro_id) === String(arbitroHistorico))
    .map(item => ({
      ...item,
      jogo: jogos.find(j => String(j.id) === String(item.jogo_id))
    }))
    .filter(item =>
      item.jogo &&
      item.jogo.data_jogo >= periodoHistorico.inicio &&
      item.jogo.data_jogo <= periodoHistorico.fim
    )
    .sort((a, b) => {
      const dataA = `${a.jogo.data_jogo || ''} ${a.jogo.horario || ''}`
      const dataB = `${b.jogo.data_jogo || ''} ${b.jogo.horario || ''}`
      return dataA.localeCompare(dataB)
    })

  const totalRecebidoQuinzena = jogosDaQuinzena.reduce(
    (total, item) => total + Number(item.valor_recebido || 0), 0
  )

  const percentualQuinzena = totalRecebidoQuinzena * 0.10
  const mensalidadeQuinzena = totalRecebidoQuinzena > 0 ? 5 : 0

  const totalDevidoQuinzena = totalRecebidoQuinzena > 0
    ? Math.min(75, Math.max(30, percentualQuinzena + mensalidadeQuinzena))
    : 30

  async function sair() {
    await supabase.auth.signOut()
    setArbitros([])
    setJogos([])
    setArbitragem([])
    setFechamentos([])
  }

  if (carregando) return <main>Carregando...</main>

  if (modo === 'novaSenha') {
    return (
      <main className="login">
        <section className="painel">
          <img   src="/fef7al-logo.png"   alt="Logo FEF7AL"   className="logo-fef7al" />
          <h2>Redefinir senha</h2>
          <p>Digite e confirme sua nova senha.</p>

          <form onSubmit={salvarNovaSenha}>
            <label>Nova senha</label>
            <input
              type="password"
              value={novaSenha}
              onChange={e => setNovaSenha(e.target.value)}
              minLength={6}
              required
            />

            <label>Confirmar nova senha</label>
            <input
              type="password"
              value={confirmarSenha}
              onChange={e => setConfirmarSenha(e.target.value)}
              minLength={6}
              required
            />

            <button type="submit">Salvar nova senha</button>
          </form>

          {mensagem && <p className="mensagem">{mensagem}</p>}
        </section>
      </main>
    )
  }

  if (!sessao) {
    return (
      <main className="login">
        <section className="painel">
          <img   src="/fef7al-logo.png"   alt="Logo FEF7AL"   className="logo-fef7al" />
          <h2>Gestão de Arbitragem</h2>

          {modo === 'recuperar' ? (
            <>
              <p>Informe seu e-mail para receber o link de recuperação.</p>

              <form onSubmit={recuperarSenha}>
                <label>E-mail cadastrado</label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                />
                <button type="submit">Enviar recuperação</button>
              </form>

              <button
                type="button"
                className="atualizar"
                onClick={() => {
                  setModo('login')
                  setMensagem('')
                }}
              >
                Voltar ao login
              </button>
            </>
          ) : (
            <>
              <p>Acesse com seu e-mail e senha.</p>

              <form onSubmit={entrar}>
                <label>E-mail</label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                />

                <label>Senha</label>
                <input
                  type="password"
                  value={senha}
                  onChange={e => setSenha(e.target.value)}
                  required
                />

                <button type="submit">Entrar</button>
              </form>

              <button
                type="button"
                className="atualizar"
                onClick={() => {
                  setModo('recuperar')
                  setMensagem('')
                }}
              >
                Esqueci minha senha
              </button>
            </>
          )}

          {mensagem && <p className="mensagem">{mensagem}</p>}
        </section>
      </main>
    )
  }

  const menu = [
    { id: 'inicio', nome: 'Início', icone: '⌂' },
    { id: 'arbitros', nome: 'Árbitros', icone: '♟' },
    { id: 'jogos', nome: 'Jogos', icone: '⚽' },
    { id: 'escalas', nome: 'Escalas', icone: '☷' },
    { id: 'historico', nome: 'Histórico individual', icone: '◷' },
    { id: 'financeiro', nome: 'Financeiro', icone: 'R$' }
  ]

  const resumoFinanceiro = arbitros.map(calcularFinanceiro)

  const totalGeralFinanceiro = resumoFinanceiro.reduce(
    (total, item) => total + item.totalDevido, 0
  )

  const totalPagoFinanceiro = resumoFinanceiro.reduce(
    (total, item) => total + (item.fechamentoSalvo?.pago ? item.totalDevido : 0), 0
  )
  const linhasRelatorioColetivo = resumoFinanceiro.map(item => ({
  ...item,
  pago: Boolean(item.fechamentoSalvo?.pago)
}))

const totalRecebidoColetivo = linhasRelatorioColetivo.reduce(
  (total, item) => total + Number(item.totalRecebido || 0), 0
)

const totalJogosColetivo = linhasRelatorioColetivo.reduce(
  (total, item) => total + Number(item.totalJogos || 0), 0
)

const totalPendenteFinanceiro = totalGeralFinanceiro - totalPagoFinanceiro
  return (
    <main className="app">
      <aside className="menu-lateral">
        <div className="marca">
          <img   src="/fef7al-logo.png"   alt="Logo FEF7AL"   className="logo-fef7al" />
          <p>Gestão de Arbitragem</p>
        </div>

        <nav>
          {menu.map(item => (
            <button
              key={item.id}
              type="button"
              className={`item-menu ${abaAtiva === item.id ? 'ativo' : ''}`}
              onClick={() => setAbaAtiva(item.id)}
            >
              <span>{item.icone}</span>
              {item.nome}
            </button>
          ))}
        </nav>

        <button className="sair menu-sair" onClick={sair}>
          Sair do sistema
        </button>
      </aside>

      <div className="conteudo-app">
        <header className="topo-app">
          <div>
            <h2>{menu.find(item => item.id === abaAtiva)?.nome || 'FEF7AL'}</h2>
            <p>Sistema de Gestão de Arbitragem</p>
          </div>
        </header>

        {mensagem && (
          <section className="painel">
            <p className="mensagem">{mensagem}</p>
          </section>
        )}

        {abaAtiva === 'inicio' && (
          <>
            <section className="painel">
              <h2>Bem-vindo à FEF7AL</h2>
              <p>Escolha uma seção no menu para acessar as funções do sistema.</p>
            </section>

            <div className="resumo-inicio">
              <article className="cartao-resumo">
                <span>Árbitros cadastrados</span>
                <strong>{arbitros.length}</strong>
              </article>

              <article className="cartao-resumo">
                <span>Jogos cadastrados</span>
                <strong>{jogos.length}</strong>
              </article>

              <article className="cartao-resumo">
                <span>Escalas registradas</span>
                <strong>{arbitragem.length}</strong>
              </article>
            </div>
          </>
        )}

        {abaAtiva === 'arbitros' && (
          <>
            <section className="painel">
              <h2>Cadastro de árbitros</h2>

              <form onSubmit={cadastrarArbitro}>
                <label>Nome do árbitro</label>
                <input
                  value={nome}
                  onChange={e => setNome(e.target.value)}
                  placeholder="Digite o nome"
                  required
                />

                <label>Telefone</label>
                <input
                  value={telefone}
                  onChange={e => setTelefone(e.target.value)}
                  placeholder="Digite o telefone"
                />

                <button type="submit">Cadastrar árbitro</button>
              </form>
            </section>

            <section className="painel">
              <h2>Árbitros cadastrados ({arbitros.length})</h2>

              {arbitros.length === 0 ? (
                <p>Nenhum árbitro cadastrado.</p>
              ) : (
                arbitros.map(arbitro => (
                  <article className="arbitro" key={arbitro.id}>
                    <strong>{arbitro.nome}</strong>
                    <span>{arbitro.telefone || 'Sem telefone'}</span>
                    <small>{arbitro.ativo ? 'Ativo' : 'Inativo'}</small>
                  </article>
                ))
              )}

              <button className="atualizar" onClick={carregarArbitros}>
                Atualizar lista
              </button>
            </section>
          </>
        )}

        {abaAtiva === 'escalas' && (
          <section className="painel">
            <h2>Escala de arbitragem</h2>

            <form onSubmit={salvarEscala}>
              <label>Selecione o jogo</label>

              <select
                value={jogoEscala}
                onChange={e => selecionarJogoParaEscala(e.target.value)}
                required
              >
                <option value="">Escolha um jogo</option>

                {jogos.map(jogo => (
                  <option key={jogo.id} value={jogo.id}>
                    {formatarData(jogo.data_jogo)} - {jogo.horario} - {jogo.equipe_a} x {jogo.equipe_b}
                  </option>
                ))}
              </select>

              <label>Selecione os árbitros e informe o valor de cada um</label>

              {arbitros.filter(a => a.ativo).map(arbitro => {
                const id = String(arbitro.id)

                return (
                  <article className="arbitro" key={id}>
                    <label>
                      <input
                        type="checkbox"
                        checked={arbitrosSelecionados.includes(id)}
                        onChange={() => alternarArbitro(id)}
                        style={{ width: 'auto', marginRight: 8 }}
                      />
                      {arbitro.nome}
                    </label>

                    {arbitrosSelecionados.includes(id) && (
                      <>
                        <label>Valor recebido (R$)</label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={valoresEscala[id] ?? ''}
                          onChange={e => setValoresEscala(atual => ({
                            ...atual,
                            [id]: e.target.value
                          }))}
                          placeholder="Ex.: 70,00"
                          required
                        />
                      </>
                    )}
                  </article>
                )
              })}

              <label>Observações da escala</label>
              <input
                value={observacoesEscala}
                onChange={e => setObservacoesEscala(e.target.value)}
                placeholder="Observações (opcional)"
              />

              <button type="submit" disabled={salvandoEscala || !jogoEscala}>
                {salvandoEscala ? 'Salvando escala...' : 'Salvar escala'}
              </button>
            </form>

            {jogoEscala && (
              <>
                <h3>Árbitros já escalados neste jogo</h3>

                {arbitragem.filter(item => String(item.jogo_id) === String(jogoEscala)).length === 0 ? (
                  <p>Nenhum árbitro escalado ainda.</p>
                ) : (
                  arbitragem
                    .filter(item => String(item.jogo_id) === String(jogoEscala))
                    .map(item => {
                      const arbitro = arbitros.find(
                        a => String(a.id) === String(item.arbitro_id)
                      )

                      return (
                        <article className="arbitro" key={item.id}>
                          <strong>{arbitro?.nome || 'Árbitro não encontrado'}</strong>
                          <span>Recebido: {formatarDinheiro(item.valor_recebido)}</span>

                          {escalaEditandoId === item.id ? (
                            <>
                              <label>Escolha o árbitro substituto</label>
                              <select
                                value={novoArbitroEscala}
                                onChange={e => setNovoArbitroEscala(e.target.value)}
                              >
                                <option value="">Selecione o novo árbitro</option>
                                {arbitros
                                  .filter(a => a.ativo && String(a.id) !== String(item.arbitro_id))
                                  .map(a => (
                                    <option key={a.id} value={a.id}>
                                      {a.nome}
                                    </option>
                                  ))}
                              </select>

                              <button
                                type="button"
                                onClick={() => salvarTrocaArbitro(item)}
                              >
                                Salvar substituição
                              </button>

                              <button
                                type="button"
                                className="atualizar"
                                onClick={cancelarEdicaoEscala}
                              >
                                Cancelar
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              className="atualizar"
                              onClick={() => iniciarEdicaoEscala(item)}
                            >
                              Editar escala / Trocar árbitro
                            </button>
                          )}

                          <button
                            type="button"
                            className="atualizar"
                            onClick={() => excluirEscala(item)}
                          >
                            Retirar da escala
                          </button>
                        </article>
                      )
                    })
                )}
              </>
            )}
          </section>
        )}

        {abaAtiva === 'historico' && (
          <>
            <section className="painel">
              <h2>Histórico individual de árbitros</h2>

              <label>Selecione o árbitro</label>
              <select
                value={arbitroHistorico}
                onChange={e => setArbitroHistorico(e.target.value)}
              >
                <option value="">Todos os árbitros</option>
                {arbitros.map(arbitro => (
                  <option key={arbitro.id} value={arbitro.id}>
                    {arbitro.nome}
                  </option>
                ))}
              </select>

              <label>Data inicial</label>
              <input
                type="date"
                value={dataInicio}
                onChange={e => setDataInicio(e.target.value)}
              />

              <label>Data final</label>
              <input
                type="date"
                value={dataFim}
                onChange={e => setDataFim(e.target.value)}
              />

              <h3>Quantidade de jogos: {escalasDoHistorico.length}</h3>
              <h3>Total recebido: {formatarDinheiro(totalHistorico)}</h3>

              {escalasDoHistorico.length === 0 ? (
                <p>Nenhum registro encontrado para esse filtro.</p>
              ) : (
                escalasDoHistorico.map(item => (
                  <article className="arbitro" key={item.id}>
                    <strong>{item.arbitro?.nome || 'Árbitro'}</strong>
                    <span>
                      Data: {formatarData(item.jogo.data_jogo)} • Horário: {item.jogo.horario || ''}
                    </span>
                    <span>{item.jogo.competicao || ''}</span>
                    <span>{item.jogo.equipe_a} x {item.jogo.equipe_b}</span>
                    <span>Local: {item.jogo.local_jogo || 'Não informado'}</span>
                    <strong>Recebido: {formatarDinheiro(item.valor_recebido)}</strong>
                    {item.observacoes && <small>Observação: {item.observacoes}</small>}
                  </article>
                ))
              )}

              <button
                type="button"
                className="atualizar"
                onClick={carregarArbitragem}
              >
                Atualizar histórico
              </button>
            </section>

            <section className="painel relatorio-quinzena">
              <h2>Relatório financeiro da quinzena</h2>
              <p>
                Escolha o árbitro, o mês e a quinzena para consultar os jogos
                e o resumo financeiro.
              </p>

              <label>Árbitro</label>
              <select
                value={arbitroHistorico}
                onChange={e => setArbitroHistorico(e.target.value)}
                required
              >
                <option value="">Selecione um árbitro</option>
                {arbitros.map(arbitro => (
                  <option key={arbitro.id} value={arbitro.id}>
                    {arbitro.nome}
                  </option>
                ))}
              </select>

              <label>Mês</label>
              <input
                type="month"
                value={mesHistorico}
                onChange={e => setMesHistorico(e.target.value)}
              />

              <label>Quinzena</label>
              <select
                value={quinzenaHistorico}
                onChange={e => setQuinzenaHistorico(e.target.value)}
              >
                <option value="1">1ª quinzena — dia 1 ao dia 15</option>
                <option value="2">2ª quinzena — dia 16 até o fim do mês</option>
              </select>

              <p>
                <strong>Período:</strong> {formatarData(periodoHistorico.inicio)}
                {' '}até{' '}
                {formatarData(periodoHistorico.fim)}
              </p>

              {!arbitroHistorico ? (
                <p>Selecione um árbitro para montar o relatório.</p>
              ) : (
                <>
                  <div className="resumo-inicio">
                    <article className="cartao-resumo">
                      <span>Jogos realizados</span>
                      <strong>{jogosDaQuinzena.length}</strong>
                    </article>

                    <article className="cartao-resumo">
                      <span>Total recebido</span>
                      <strong>{formatarDinheiro(totalRecebidoQuinzena)}</strong>
                    </article>

                    <article className="cartao-resumo">
                      <span>10% da taxa</span>
                      <strong>{formatarDinheiro(percentualQuinzena)}</strong>
                    </article>

                    <article className="cartao-resumo">
                                            <span>Mensalidade</span>
                      <strong>{formatarDinheiro(mensalidadeQuinzena)}</strong>
                    </article>
                  </div>

                  <h3>
                    Total a pagar à FEF7AL: {formatarDinheiro(totalDevidoQuinzena)}
                  </h3>

                  {carregandoFechamentoHistorico ? (
                    <p>Consultando situação do pagamento...</p>
                  ) : (
                    <p>
                      <strong>Situação:</strong>{' '}
                      {fechamentoHistorico?.pago ? 'PAGO' : 'PENDENTE'}
                      {!fechamentoHistorico && ' — fechamento ainda não salvo no Financeiro'}
                    </p>
                  )}

                  <h3>Jogos da quinzena ({jogosDaQuinzena.length})</h3>

                  {jogosDaQuinzena.length === 0 ? (
                    <p>Nenhum jogo encontrado nesta quinzena.</p>
                  ) : (
                    jogosDaQuinzena.map(item => (
                      <article className="arbitro" key={item.id}>
                        <strong>
                          {formatarData(item.jogo.data_jogo)} • {item.jogo.horario || ''}
                        </strong>
                        <span>{item.jogo.competicao || 'Competição não informada'}</span>
                        <strong>{item.jogo.equipe_a} x {item.jogo.equipe_b}</strong>
                        <span>Local: {item.jogo.local_jogo || 'Não informado'}</span>
                        <span>Valor recebido: {formatarDinheiro(item.valor_recebido)}</span>
                        {item.observacoes && (
                          <small>Observação: {item.observacoes}</small>
                        )}
                        {item.jogo.observacoes && (
                          <small>Observação do jogo: {item.jogo.observacoes}</small>
                        )}
                      </article>
                    ))
                  )}


<button
  type="button"
  onClick={() => gerarRelatorioQuinzenaPDF({
    arbitro: arbitros.find(
      a => String(a.id) === String(arbitroHistorico)
    )?.nome || 'Árbitro',
    inicio: periodoHistorico.inicio,
    fim: periodoHistorico.fim,
    jogos: jogosDaQuinzena,
    totalRecebido: totalRecebidoQuinzena,
    percentual: percentualQuinzena,
    mensalidade: mensalidadeQuinzena,
    totalDevido: totalDevidoQuinzena,
    pago: Boolean(fechamentoHistorico?.pago),
    formatarData
  })}
>
  Gerar relatório em PDF
</button>



                </>
              )}
            </section>
          </>
        )}

        {abaAtiva === 'jogos' && (
          <>
            <section className="painel">
              <h2>{jogoEditando ? 'Editar jogo' : 'Cadastro de jogos'}</h2>

              <form onSubmit={salvarJogo}>
                <label>Data do jogo</label>
                <input
                  type="date"
                  value={dataJogo}
                  onChange={e => setDataJogo(e.target.value)}
                  required
                />

                <label>Horário</label>
                <input
                  type="time"
                  value={horario}
                  onChange={e => setHorario(e.target.value)}
                  required
                />

                <label>Competição</label>
                <input
                  value={competicao}
                  onChange={e => setCompeticao(e.target.value)}
                  placeholder="Nome da competição"
                  required
                />

                <label>Equipe A</label>
                <input
                  value={equipeA}
                  onChange={e => setEquipeA(e.target.value)}
                  placeholder="Nome da primeira equipe"
                  required
                />

                <label>Equipe B</label>
                <input
                  value={equipeB}
                  onChange={e => setEquipeB(e.target.value)}
                  placeholder="Nome da segunda equipe"
                  required
                />

                <label>Local do jogo</label>
                <input
                  value={localJogo}
                  onChange={e => setLocalJogo(e.target.value)}
                  placeholder="Arena / campo"
                />

                <label>Observações</label>
                <input
                  value={observacoesJogo}
                  onChange={e => setObservacoesJogo(e.target.value)}
                  placeholder="Observações (opcional)"
                />

                <button type="submit" disabled={salvandoJogo}>
                  {salvandoJogo
                    ? 'Salvando...'
                    : jogoEditando
                      ? 'Salvar alterações'
                      : 'Cadastrar jogo'}
                </button>

                {jogoEditando && (
                  <button
                    type="button"
                    className="atualizar"
                    onClick={limparFormularioJogo}
                  >
                    Cancelar edição
                  </button>
                )}
              </form>
            </section>

            <section className="painel">
              <h2>Jogos cadastrados ({jogos.length})</h2>

              {jogos.length === 0 ? (
                <p>Nenhum jogo cadastrado.</p>
              ) : (
                jogos.map(jogo => (
                  <article className="arbitro" key={jogo.id}>
                    <strong>{jogo.equipe_a} x {jogo.equipe_b}</strong>
                    <span>
                      {formatarData(jogo.data_jogo)} • {jogo.horario || ''}
                    </span>
                    <span>{jogo.competicao || ''}</span>
                    <span>{jogo.local_jogo || 'Local não informado'}</span>
                    {jogo.observacoes && <small>{jogo.observacoes}</small>}

                    <button
                      type="button"
                      className="atualizar"
                      onClick={() => prepararEdicaoJogo(jogo)}
                    >
                      Editar
                    </button>

                    <button type="button" onClick={() => excluirJogo(jogo)}>
                      Excluir
                    </button>
                  </article>
                ))
              )}

              <button
                type="button"
                className="atualizar"
                onClick={carregarJogos}
              >
                Atualizar jogos
              </button>
            </section>
          </>
        )}

        {abaAtiva === 'financeiro' && (
          <>
            <section className="painel">
              <h2>Fechamento financeiro quinzenal</h2>
              <p>Selecione o mês e a quinzena para calcular os valores de cada árbitro.</p>

              <label>Mês do fechamento</label>
              <input
                type="month"
                value={mesFinanceiro}
                onChange={e => setMesFinanceiro(e.target.value)}
              />

              <label>Quinzena</label>
              <select
                value={quinzenaFinanceira}
                onChange={e => setQuinzenaFinanceira(e.target.value)}
              >
                <option value="1">1ª quinzena — dia 1 ao dia 15</option>
                <option value="2">2ª quinzena — dia 16 até o fim do mês</option>
              </select>

              <p>
                <strong>Período:</strong>{' '}
                {formatarData(periodoFinanceiro.inicio)} até{' '}
                {formatarData(periodoFinanceiro.fim)}
              </p>

              <p>
                <strong>Regra:</strong> 10% do recebido + R$ 5 de mensalidade
                quando houver trabalho, com mínimo de R$ 30 e máximo de R$ 75.
                Sem trabalho, o valor é R$ 30.
              </p>

              <button
                type="button"
                onClick={salvarFechamento}
                disabled={
                  salvandoFechamento ||
                  carregandoFechamentos ||
                  arbitros.length === 0
                }
              >
                {salvandoFechamento
                  ? 'Salvando fechamentos...'
                  : 'Salvar fechamento da quinzena'}
              </button>

              <button
                type="button"
                className="atualizar"
                onClick={carregarFechamentos}
                disabled={carregandoFechamentos}
              >
                {carregandoFechamentos ? 'Atualizando...' : 'Atualizar fechamentos'}
              </button>
            </section>

            <section className="painel">

<section className="painel">
  <h2>Relatório coletivo da quinzena</h2>

  <p>
    Todos os árbitros no período selecionado, inclusive quem não trabalhou.
  </p>

  <p>
    <strong>Período:</strong>{" "}
    {formatarData(periodoFinanceiro.inicio)} até{" "}
    {formatarData(periodoFinanceiro.fim)}
  </p>

  <div style={{ overflowX: 'auto', width: '100%' }}>
    <table style={{
      width: '100%',
      borderCollapse: 'collapse',
      minWidth: '760px'
    }}>
      <thead>
        <tr>
          <th>Árbitro</th>
          <th>Jogos</th>
          <th>Total recebido</th>
          <th>10%</th>
          <th>Mensalidade</th>
          <th>Total devido</th>
          <th>Situação</th>
        </tr>
      </thead>

      <tbody>
        {linhasRelatorioColetivo.map(item => (
          <tr key={item.arbitro.id}>
            <td>{item.arbitro.nome}</td>
            <td>{item.totalJogos}</td>
            <td>{formatarDinheiro(item.totalRecebido)}</td>
            <td>{formatarDinheiro(item.percentual)}</td>
            <td>{formatarDinheiro(item.mensalidade)}</td>
            <td>{formatarDinheiro(item.totalDevido)}</td>
            <td>{item.pago ? 'PAGO' : 'PENDENTE'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>

  <hr />

  <h3>Totais gerais da quinzena</h3>

  <p><strong>Quantidade de árbitros:</strong> {linhasRelatorioColetivo.length}</p>
  <p><strong>Total de jogos:</strong> {totalJogosColetivo}</p>
  <p><strong>Total recebido:</strong> {formatarDinheiro(totalRecebidoColetivo)}</p>
  <p><strong>Total devido à FEF7AL:</strong> {formatarDinheiro(totalGeralFinanceiro)}</p>
  <p><strong>Total pago:</strong> {formatarDinheiro(totalPagoFinanceiro)}</p>
  <p><strong>Total pendente:</strong> {formatarDinheiro(totalPendenteFinanceiro)}</p>

  <button
    type="button"
    onClick={() => gerarRelatorioColetivoPDF({
      periodo: {
        inicio: periodoFinanceiro.inicio,
        fim: periodoFinanceiro.fim,
        inicioBR: formatarData(periodoFinanceiro.inicio),
        fimBR: formatarData(periodoFinanceiro.fim)
      },
      linhas: linhasRelatorioColetivo
    })}
  >
    Gerar relatório coletivo em PDF
  </button>
</section>

              <h2>Resumo financeiro</h2>
              <p>
                <strong>Total devido:</strong>{' '}
                {formatarDinheiro(totalGeralFinanceiro)}
              </p>
              <p>
                <strong>Total já pago:</strong>{' '}
                {formatarDinheiro(totalPagoFinanceiro)}
              </p>
              <p>
                <strong>Total pendente:</strong>{' '}
                {formatarDinheiro(totalGeralFinanceiro - totalPagoFinanceiro)}
              </p>
            </section>

            <section className="painel">
              <h2>Valores por árbitro</h2>

              {carregandoFechamentos ? (
                <p>Carregando fechamentos...</p>
              ) : arbitros.length === 0 ? (
                <p>Nenhum árbitro cadastrado.</p>
              ) : (
                resumoFinanceiro.map(item => (
                  <article className="arbitro" key={item.arbitro.id}>
                    <strong>{item.arbitro.nome}</strong>
                    <span>Quantidade de jogos: {item.totalJogos}</span>
                    <span>Total recebido: {formatarDinheiro(item.totalRecebido)}</span>
                    <span>10%: {formatarDinheiro(item.percentual)}</span>
                    <span>Mensalidade: {formatarDinheiro(item.mensalidade)}</span>
                    <strong>Total devido: {formatarDinheiro(item.totalDevido)}</strong>

                    {item.fechamentoSalvo ? (
                      <>
                        <span
                          style={{
                            display: 'inline-block',
                            width: 'fit-content',
                            padding: '6px 12px',
                            borderRadius: '6px',
                            fontWeight: 'bold',
                            color: item.fechamentoSalvo.pago ? '#166534' : '#991b1b',
                            backgroundColor: item.fechamentoSalvo.pago ? '#dcfce7' : '#fee2e2'
                          }}
                        >
                          {item.fechamentoSalvo.pago ? 'PAGO' : 'PENDENTE'}
                        </span>

                        <button
                          type="button"
                          className="atualizar"
                          onClick={() => alterarPagamento(item.fechamentoSalvo)}
                        >
                          {item.fechamentoSalvo.pago
                            ? 'Desmarcar pagamento'
                            : 'Marcar como pago'}
                        </button>
                      </>
                    ) : (
                      <small>Fechamento ainda não salvo.</small>
                    )}
                  </article>
                ))
              )}
            </section>
          </>
        )}

        <footer>FEF7AL • Sistema de Gestão de Arbitragem</footer>
      </div>
    </main>
  )
}
