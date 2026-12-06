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
      ? await supabase
          .from('jogos')
          .update(dadosJogo)
          .eq('id', jogoEditando.id)
      : await supabase
          .from('jogos')
          .insert([dadosJogo])

    setSalvandoJogo(false)

    if (resultado.error) {
      setMensagem('Erro ao salvar jogo: ' + resultado.error.message)
      return
    }

    setMensagem(
      jogoEditando
        ? 'Jogo atualizado com sucesso!'
        : 'Jogo cadastrado com sucesso!'
    )

    limparFormularioJogo()
    carregarJogos()
  }

  async function excluirJogo(jogo) {
    const confirmado = window.confirm(
      `Tem certeza que deseja excluir o jogo ${jogo.equipe_a} x ${jogo.equipe_b}?`
    )

    if (!confirmado) return

    const { error } = await supabase
      .from('jogos')
      .delete()
      .eq('id', jogo.id)

    if (error) {
      setMensagem('Erro ao excluir jogo: ' + error.message)
    } else {
      setMensagem('Jogo excluído com sucesso.')

      if (jogoEditando?.id === jogo.id) {
        limparFormularioJogo()
      }

      carregarJogos()
    }
  }

  async function sair() {
    await supabase.auth.signOut()
    setArbitros([])
    setJogos([])
  }

  if (carregando) return <main>Carregando...</main>

  if (modo === 'novaSenha') {
    return (
      <main className="login">
        <section className="painel">
          <h1>FEF7AL</h1>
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
          <h1>FEF7AL</h1>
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
