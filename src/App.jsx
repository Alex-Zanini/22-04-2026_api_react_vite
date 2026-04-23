import { useState } from 'react'
import './App.css'

function App() {
  const [cep, setCep] = useState('')
  const [dados, setDados] = useState(null)
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState('')

  const consultarComTimeout = async (url) => {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 8000)

    try {
      const response = await fetch(url, { signal: controller.signal })

      if (!response.ok) {
        throw new Error('Falha ao consultar o serviço de CEP.')
      }

      return await response.json()
    } finally {
      clearTimeout(timeoutId)
    }
  }

  const consultarCep = async (cepLimpo) => {
    try {
      const viaCep = await consultarComTimeout(
        `https://viacep.com.br/ws/${cepLimpo}/json/`,
      )

      if (!viaCep.erro) {
        return {
          cep: viaCep.cep,
          logradouro: viaCep.logradouro,
          bairro: viaCep.bairro,
          localidade: viaCep.localidade,
          uf: viaCep.uf,
        }
      }
    } catch {
      // Tenta o fallback abaixo quando a ViaCEP não responder.
    }

    const brasilApi = await consultarComTimeout(
      `https://brasilapi.com.br/api/cep/v1/${cepLimpo}`,
    )

    return {
      cep: brasilApi.cep,
      logradouro: brasilApi.street,
      bairro: brasilApi.neighborhood,
      localidade: brasilApi.city,
      uf: brasilApi.state,
    }
  }

  const limparInformacoes = () => {
    setCep('')
    setDados(null)
    setErro('')
    setLoading(false)
  }

  const buscarCep = async (cepInformado) => {
    const cepLimpo = cepInformado.replace(/\D/g, '')

    if (!cepLimpo) {
      setErro('Informe um CEP para realizar a busca.')
      setDados(null)
      return
    }

    if (cepLimpo.length !== 8) {
      setErro('Digite um CEP válido com 8 números.')
      setDados(null)
      return
    }

    setLoading(true)
    setErro('')
    setDados(null)

    try {
      const json = await consultarCep(cepLimpo)

      if (!json || !json.cep) {
        setErro('CEP não localizado.')
        return
      }

      setDados(json)
    } catch (error) {
      if (error.name === 'AbortError') {
        setErro('A consulta demorou demais para responder. Verifique sua conexão.')
        return
      }

      setErro('CEP não localizado.')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    buscarCep(cep)
  }

  return (
    <main className="app-shell">
      <section className="hero-card">
        
        <h1>Consulta de CEP</h1>
        
        <form className="cep-form" onSubmit={handleSubmit}>
         
          <div className="field-row">
            <input
              id="cep"
              name="cep"
              inputMode="numeric"
              maxLength="8"
              placeholder="Digite o CEP (apenas números)"
              value={cep}
              onChange={(event) => {
                const apenasNumeros = event.target.value.replace(/\D/g, '')
                setCep(apenasNumeros)
              }}
            />
            <button type="submit" disabled={loading}>
              {loading ? 'Buscando...' : 'Buscar'}
            </button>
            <button type="button" className="secondary" onClick={limparInformacoes}>
              Limpar
            </button>
          </div>
        </form>

        {erro && <p className="message error">{erro}</p>}
        {loading && <p className="message loading">Consultando CEP...</p>}

        {dados && (
          <div className="result-card">
            <div>
              <span className="result-label">CEP</span>
              <strong>{dados.cep || 'Não informado'}</strong>
            </div>
            <div>
              <span className="result-label">Rua</span>
              <strong>{dados.logradouro || 'Não informado'}</strong>
            </div>
            <div>
              <span className="result-label">Bairro</span>
              <strong>{dados.bairro || 'Não informado'}</strong>
            </div>
            <div>
              <span className="result-label">Cidade</span>
              <strong>{dados.localidade || 'Não informado'}</strong>
            </div>
            <div>
              <span className="result-label">Estado</span>
              <strong>{dados.uf || 'Não informado'}</strong>
            </div>
          </div>
        )}
      </section>
    </main>
  )
}

export default App
