import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowUpRight, Blocks, CalendarDays, Check, ChevronDown, ChevronRight, CircleAlert,
  CircleHelp, Copy, Database, FileText, Gamepad2, History, LoaderCircle, Menu, Music2,
  PanelLeft, Phone, Radio, RotateCcw, Search, Tag, Wallet, X,
} from 'lucide-react'
import '@fontsource/dm-sans/latin-400.css'
import '@fontsource/dm-sans/latin-500.css'
import '@fontsource/dm-sans/latin-600.css'
import '@fontsource/dm-sans/latin-700.css'
import { EmptyArt, SignalWaves } from './Illustrations'
import { Games, DataRewards } from './Products'
import { defaultOfferCode, offerCodes, offerLabel, msisdnPattern } from './offers'
import './styles.css'

type Query = { msisdn: string, offerCode: string }
type Log = { ip: string, agent: string }
type Total = { amount: number, amountXTransactions: number, transactionCount: number }
const money = new Intl.NumberFormat('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
type Result<T> = T | null | 'loading' | 'error'
type Panel = 'history' | 'help' | 'products'

const products = [
  { name: 'SDP', icon: Radio },
  { name: 'DIY', icon: Blocks },
  { name: 'Skiza', icon: Music2 },
  { name: 'Data', icon: Database },
  { name: 'Games', icon: Gamepad2 },
] as const

type Product = typeof products[number]['name']

function Sidebar({ active, onSelect, onHelp }: {
  active: Product, onSelect: (name: Product) => void, onHelp: () => void
}) {
  return (
    <div className="sidebar-content">
      <img className="brand" src="/offey-logo.png" alt="Offey Media" />
      <nav aria-label="Products">
        <h2>Products</h2>
        {products.map(({ name, icon: Icon }) => {
          const disabled = name === 'DIY' || name === 'Skiza'
          return (
            <button key={name} className="product" onClick={() => onSelect(name)} aria-current={name === active ? 'page' : undefined} disabled={disabled}>
              <Icon /> {name}
              {disabled && <span>Soon</span>}
            </button>
          )
        })}
      </nav>
      <button className="help" onClick={onHelp}><CircleHelp /> Help center</button>
      <div className="workspace">
        <span className="avatar">OM</span>
        <div><strong>Offey Media</strong><small>Admin workspace</small></div>
      </div>
    </div>
  )
}

function Modal({ title, children, close }: { title: string, children: ReactNode, close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog ref={ref} aria-label={title} onCancel={close} onClick={event => {
      if (event.target === ref.current) close()
    }}>
      <div className="modal">
        <button className="icon-button close" aria-label="Close" onClick={close}><X /></button>
        {children}
      </div>
    </dialog>
  )
}

function CopyValue({ label, value }: { label: string, value: string }) {
  const [feedback, setFeedback] = useState('')
  useEffect(() => {
    if (!feedback) return
    const id = setTimeout(() => setFeedback(''), 2000)
    return () => clearTimeout(id)
  }, [feedback])
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setFeedback('Copied')
    } catch {
      setFeedback('Select text to copy')
    }
  }
  return (
    <div className="value">
      <div>
        <dt>{label}</dt>
        <dd>{value || 'Unavailable'}</dd>
      </div>
      {value && <button className="icon-button" aria-label={'Copy ' + label} onClick={copy}>
        {feedback === 'Copied' ? <Check /> : <Copy />}
        {feedback && <span role="status">{feedback}</span>}
      </button>}
    </div>
  )
}

function ResultCard<T extends Log | Total>({ billing = false, query, retry, result, render }: {
  billing?: boolean, query: Query | null, retry: () => void, result: Result<T>, render: (data: T) => ReactNode
}) {
  const Icon = billing ? Wallet : FileText
  const title = billing ? 'Billing amount' : 'Subscription logs'
  const label = title.toLowerCase()
  return (
    <section className={`card result ${billing ? 'billing' : 'logs'}`} aria-label={title}>
      <h2><span><Icon /></span>{title}</h2>
      <div className="result-body" aria-live="polite">
        {result === 'error' ? (
          <div className="empty failure">
            <CircleAlert /><p>Couldn’t load {label}.</p>
            <button className="text-button" onClick={retry}><RotateCcw /> Try again</button>
          </div>
        ) : result === 'loading' ? (
          <div className="empty"><LoaderCircle className="spin" />Loading {label}…</div>
        ) : !result ? (
          <div className="empty">
            <EmptyArt billing={billing} />
            <p>{query
              ? billing ? 'No billing record found.' : 'No subscription logs found.'
              : billing ? 'Billing amount will appear here' : 'Subscription logs will appear here'}</p>
          </div>
        ) : render(result)}
      </div>
    </section>
  )
}

async function getResult<T>(service: string, query: Query, setResult: (result: Result<T>) => void) {
  setResult('loading')
  try {
    const response = await fetch('/api/' + service, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(query),
      signal: AbortSignal.timeout(20000),
    })
    if (!response.ok) throw new Error()
    setResult(await response.json())
  } catch {
    setResult('error')
  }
}

function App() {
  const [product, setProduct] = useState<Product>('SDP')
  const [collapsed, setCollapsed] = useState(false)
  const [panel, setPanel] = useState<Panel | null>(null)
  const [recent, setRecent] = useState<Query[]>([])
  const [number, setNumber] = useState('')
  const [offerCode, setOfferCode] = useState(defaultOfferCode)
  const [invalid, setInvalid] = useState(false)
  const [query, setQuery] = useState<Query | null>(null)
  const [log, setLog] = useState<Result<Log>>(null)
  const [total, setTotal] = useState<Result<Total>>(null)
  const input = useRef<HTMLInputElement>(null)
  const loading = log === 'loading' || total === 'loading'
  const close = () => setPanel(null)

  useEffect(() => {
    document.title = product + ' · Offey Media'
  }, [product])

  function selectProduct(name: Product) {
    setProduct(name)
    close()
    window.scrollTo(0, 0)
    if (name === 'SDP') input.current?.focus()
  }

  function search(next: Query) {
    if (loading) return
    if (!msisdnPattern.test(next.msisdn)) {
      setInvalid(true)
      input.current?.focus()
      return
    }
    setInvalid(false)
    setNumber(next.msisdn)
    setOfferCode(next.offerCode)
    setQuery(next)
    setRecent(previous => [next, ...previous.filter(item =>
      item.msisdn !== next.msisdn || item.offerCode !== next.offerCode
    )].slice(0, 10))
    close()
    getResult<Log>('subscription-logs', next, setLog)
    getResult<Total>('billing-total', next, setTotal)
  }

  function reset() {
    setNumber('')
    setOfferCode(defaultOfferCode)
    setQuery(null)
    setLog(null)
    setTotal(null)
    setInvalid(false)
    input.current?.focus()
  }

  const sidebar = <Sidebar active={product} onSelect={selectProduct} onHelp={() => setPanel('help')} />
  return (
    <div className={collapsed ? 'layout collapsed' : 'layout'}>
      <aside>{sidebar}</aside>
      <div className="page">
        <header>
          <button className="icon-button toggle" aria-label="Toggle sidebar" aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)}><PanelLeft /></button>
          <button className="icon-button menu" aria-label="Open menu" onClick={() => setPanel('products')}><Menu /></button>
          <div className="breadcrumb">Products <ChevronRight /><strong>{product}</strong></div>
          <div className="date"><CalendarDays />{new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
          {product === 'SDP' && <button className="history" onClick={() => setPanel('history')}><History /> Recent lookups</button>}
        </header>
        {product === 'Games' && <Games />}
        {product === 'Data' && <DataRewards />}
        {product === 'SDP' && <main>
          <section className="card lookup" aria-labelledby="lookup-title">
            <div className="banner">
              <SignalWaves />
              <h1 id="lookup-title">Subscriber lookup</h1>
              <p>View subscription logs and billing totals for a subscriber.</p>
            </div>
            <form noValidate onSubmit={event => {
              event.preventDefault()
              search({ msisdn: number.trim().replace(/^\+/, ''), offerCode })
            }}>
              <div className="field">
                <label htmlFor="msisdn">MSISDN</label>
                <div className="control">
                  <Phone />
                  <input ref={input} value={number} id="msisdn" type="tel" inputMode="numeric" required
                    autoComplete="off" placeholder="Enter MSISDN" aria-invalid={invalid} aria-describedby={invalid ? 'error' : undefined}
                    onChange={event => { setNumber(event.target.value); setInvalid(false) }} />
                </div>
                {invalid && <small id="error" role="alert">Enter an MSISDN with up to 15 digits.</small>}
              </div>
              <div className="field">
                <label htmlFor="offer">Offer code</label>
                <div className="control">
                  <Tag />
                  <select value={offerCode} id="offer" onChange={event => setOfferCode(event.target.value)}>
                    {offerCodes.map(code => <option key={code} value={code}>{offerLabel(code)}</option>)}
                  </select>
                  <ChevronDown className="chevron" />
                </div>
              </div>
              <button className="primary" disabled={loading} type="submit">
                {loading ? <><LoaderCircle className="spin" /> Searching</> : <><Search /> Look up</>}
              </button>
            </form>
          </section>
          {query && <div className="summary">
            <span>Results for <strong>{query.msisdn}</strong> · {offerLabel(query.offerCode)}</span>
            <button className="text-button" disabled={loading} onClick={reset}><X />Clear</button>
          </div>}
          <div className="results">
            <ResultCard<Log> query={query} result={log} retry={() => getResult<Log>('subscription-logs', query!, setLog)}
              render={data => <dl><CopyValue label="IP address" value={data.ip} /><CopyValue label="User agent" value={data.agent} /></dl>} />
            <ResultCard<Total> billing query={query} result={total} retry={() => getResult<Total>('billing-total', query!, setTotal)}
              render={data => <div className="total">
                <span>Total billed amount</span>
                <strong>{money.format(data.amountXTransactions)}</strong>
                <dl className="breakdown">
                  <div><dt>Amount per transaction</dt><dd>{money.format(data.amount)}</dd></div>
                  <div><dt>No of transactions</dt><dd>{data.transactionCount.toLocaleString('en-GB')}</dd></div>
                </dl>
              </div>} />
          </div>
        </main>}
      </div>
      {panel && <Modal key={panel} title={panel === 'history' ? 'Recent lookups' : panel === 'products' ? 'Products' : 'Help center'} close={close}>
        {panel === 'products' ? sidebar : panel === 'history' ? (
          <>
            <h2>Recent lookups</h2>
            {recent.length ? <>
              <p>Select a lookup to run it again. History clears on refresh.</p>
              {recent.map(item => <button key={item.msisdn + '-' + item.offerCode} className="past" disabled={loading} onClick={() => search(item)}>
                <strong>{item.msisdn}</strong> {offerLabel(item.offerCode)} <ArrowUpRight />
              </button>)}
              <button className="text-button" onClick={() => setRecent([])}>Clear history</button>
            </> : <p>No lookups yet in this session.</p>}
          </>
        ) : (
          <>
            <h2>Help center</h2>
            <h3>Where do the Games and Data figures come from?</h3>
            <p>Games shows sample rankings and previous winners. Data shows example reward counts for the last three complete months.</p>
            <h3>How do I look up a subscriber?</h3>
            <p>Enter the subscriber’s phone number (MSISDN) with the country code, for example 254700000001. Select the offer code, then choose Look up.</p>
            <h3>What do the results show?</h3>
            <p>The first subscription log shows the IP address and user agent. The billing card shows the total billed, the amount per transaction and the transaction count for the selected offer.</p>
            <h3>How do I remove a lookup?</h3>
            <p>Choose Clear to reset the results. Open Recent lookups to clear your search history, or refresh the page to clear both.</p>
          </>
        )}
      </Modal>}
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
