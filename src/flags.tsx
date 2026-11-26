import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import flagsmith from 'flagsmith'

/**
 * FocusFlow flag layer.
 *
 * Two modes:
 *  - LIVE: VITE_FLAGSMITH_ENVIRONMENT_ID is set -> flags come from Flagsmith,
 *    polled every 5s so dashboard changes appear in the app in near real time.
 *  - LOCAL FALLBACK: no environment ID -> flags come from a localStorage-backed
 *    store with the same defaults, editable from the in-app Flag Lab panel.
 *    The app is fully demo-able in this mode.
 */

export type FlagName =
  | 'dark_mode'
  | 'kanban_board'
  | 'beta_analytics'
  | 'maintenance_mode'
  | 'onboarding_variant'
  | 'announcement_banner'

export interface FlagState {
  dark_mode: boolean
  kanban_board: boolean
  beta_analytics: boolean
  maintenance_mode: boolean
  onboarding_variant: string
  announcement_banner: string
}

export const FLAG_DEFAULTS: FlagState = {
  dark_mode: true,
  kanban_board: false,
  beta_analytics: false,
  maintenance_mode: false,
  onboarding_variant: 'a',
  announcement_banner: '',
}

export const FLAG_META: Record<
  FlagName,
  { label: string; kind: 'boolean' | 'string'; hint: string }
> = {
  dark_mode: {
    label: 'Dark mode',
    kind: 'boolean',
    hint: 'Theme kill/rollout switch for the whole UI',
  },
  kanban_board: {
    label: 'Kanban board',
    kind: 'boolean',
    hint: 'Percentage-rollout candidate: board view vs classic list',
  },
  beta_analytics: {
    label: 'Beta analytics',
    kind: 'boolean',
    hint: 'Segment-gated beta feature (beta_tester trait)',
  },
  maintenance_mode: {
    label: 'Maintenance mode',
    kind: 'boolean',
    hint: 'Emergency kill switch: banner + writes disabled',
  },
  onboarding_variant: {
    label: 'Onboarding variant',
    kind: 'string',
    hint: 'Multivariate A/B test: "a" classic, "b" bold',
  },
  announcement_banner: {
    label: 'Announcement banner',
    kind: 'string',
    hint: 'Remote config: banner text, empty = hidden',
  },
}

export interface Persona {
  id: string
  label: string
  description: string
  traits: Record<string, string | boolean>
}

export const PERSONAS: Persona[] = [
  {
    id: 'anonymous',
    label: 'Anonymous visitor',
    description: 'No identity, default flags only',
    traits: {},
  },
  {
    id: 'aarav-free',
    label: 'Aarav · Free plan',
    description: 'Identified free user',
    traits: { plan: 'free', beta_tester: false },
  },
  {
    id: 'priya-pro',
    label: 'Priya · Pro plan',
    description: 'Identified pro user',
    traits: { plan: 'pro', beta_tester: false },
  },
  {
    id: 'kabir-beta',
    label: 'Kabir · Beta tester',
    description: 'Pro user in the beta segment',
    traits: { plan: 'pro', beta_tester: true },
  },
]

const ENV_ID = (import.meta.env.VITE_FLAGSMITH_ENVIRONMENT_ID as string | undefined)?.trim()
export const FLAGSMITH_LIVE = Boolean(ENV_ID)

const LOCAL_KEY = 'focusflow.flags.local.v1'
const PERSONA_KEY = 'focusflow.persona.v1'

function loadLocalFlags(): FlagState {
  try {
    const raw = localStorage.getItem(LOCAL_KEY)
    if (!raw) return { ...FLAG_DEFAULTS }
    return { ...FLAG_DEFAULTS, ...(JSON.parse(raw) as Partial<FlagState>) }
  } catch {
    return { ...FLAG_DEFAULTS }
  }
}

interface FlagsContextValue {
  flags: FlagState
  live: boolean
  ready: boolean
  persona: Persona
  setPersona: (p: Persona) => void
  setLocalFlag: (name: FlagName, value: boolean | string) => void
  resetLocalFlags: () => void
}

const FlagsContext = createContext<FlagsContextValue | null>(null)

function readFlagsmithState(): FlagState {
  return {
    dark_mode: flagsmith.hasFeature('dark_mode') ?? FLAG_DEFAULTS.dark_mode,
    kanban_board: flagsmith.hasFeature('kanban_board') ?? FLAG_DEFAULTS.kanban_board,
    beta_analytics: flagsmith.hasFeature('beta_analytics') ?? FLAG_DEFAULTS.beta_analytics,
    maintenance_mode:
      flagsmith.hasFeature('maintenance_mode') ?? FLAG_DEFAULTS.maintenance_mode,
    onboarding_variant:
      (flagsmith.getValue('onboarding_variant') as string | undefined) ??
      FLAG_DEFAULTS.onboarding_variant,
    announcement_banner:
      (flagsmith.getValue('announcement_banner') as string | undefined) ??
      FLAG_DEFAULTS.announcement_banner,
  }
}

export function FlagsProvider({ children }: { children: ReactNode }) {
  const [flags, setFlags] = useState<FlagState>(() =>
    FLAGSMITH_LIVE ? { ...FLAG_DEFAULTS } : loadLocalFlags(),
  )
  const [ready, setReady] = useState(!FLAGSMITH_LIVE)
  const [persona, setPersonaState] = useState<Persona>(() => {
    const saved = localStorage.getItem(PERSONA_KEY)
    return PERSONAS.find((p) => p.id === saved) ?? PERSONAS[0]
  })
  const initialised = useRef(false)

  // Live mode: init Flagsmith once, then poll so dashboard edits show up live.
  useEffect(() => {
    if (!FLAGSMITH_LIVE || initialised.current) return
    initialised.current = true
    flagsmith
      .init({
        environmentID: ENV_ID as string,
        onChange: () => {
          setFlags(readFlagsmithState())
          setReady(true)
        },
      })
      .then(() => {
        setFlags(readFlagsmithState())
        setReady(true)
        flagsmith.startListening(5000)
      })
      .catch(() => {
        // Network/config failure: keep defaults so the app still runs.
        setReady(true)
      })
    return () => flagsmith.stopListening()
  }, [])

  const setPersona = useCallback((p: Persona) => {
    setPersonaState(p)
    localStorage.setItem(PERSONA_KEY, p.id)
    if (FLAGSMITH_LIVE) {
      if (p.id === 'anonymous') {
        flagsmith.logout().then(() => setFlags(readFlagsmithState()))
      } else {
        flagsmith.identify(p.id, p.traits).then(() => setFlags(readFlagsmithState()))
      }
    } else {
      // Local fallback: emulate segment targeting for the beta flag.
      setFlags((prev) => {
        const next = { ...prev }
        if (p.traits.beta_tester === true) next.beta_analytics = true
        localStorage.setItem(LOCAL_KEY, JSON.stringify(next))
        return next
      })
    }
  }, [])

  const setLocalFlag = useCallback((name: FlagName, value: boolean | string) => {
    setFlags((prev) => {
      const next = { ...prev, [name]: value }
      localStorage.setItem(LOCAL_KEY, JSON.stringify(next))
      return next
    })
  }, [])

  const resetLocalFlags = useCallback(() => {
    localStorage.removeItem(LOCAL_KEY)
    setFlags({ ...FLAG_DEFAULTS })
  }, [])

  const value = useMemo<FlagsContextValue>(
    () => ({
      flags,
      live: FLAGSMITH_LIVE,
      ready,
      persona,
      setPersona,
      setLocalFlag,
      resetLocalFlags,
    }),
    [flags, ready, persona, setPersona, setLocalFlag, resetLocalFlags],
  )

  return <FlagsContext.Provider value={value}>{children}</FlagsContext.Provider>
}

export function useFlags(): FlagsContextValue {
  const ctx = useContext(FlagsContext)
  if (!ctx) throw new Error('useFlags must be used inside FlagsProvider')
  return ctx
}
