import { create } from 'zustand'

export type LicenseTier   = 'free' | 'pro'
export type BillingPeriod = 'monthly' | 'yearly' | 'lifetime'
export type ProFeature    =
  | 'future_self'
  | 'past_self'
  | 'knowledge_graph'
  | 'blind_spots_full'
  | 'goal_tracker'
  | 'advanced_insights'
  | 'unlimited_memories'
  | 'unlimited_projects'
  | 'twin_chat'

export const FREE_LIMITS = {
  maxMemories:  30,
  maxProjects:  3,
  maxInsights:  2,
} as const

export const PRICES = {
  monthly:  199,
  yearly:   999,
  lifetime: 1999,
} as const

// Valid license key registry.
// Valid license keys are stored as SHA-256 hashes so raw keys are not committed.
const LICENSE_KEY_PATTERN = /^TWIN-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/

const VALID_KEY_HASHES = new Set([
  "07ae7532166e9f922aea38f35429c7ba1dd882dba474883be2397eb0bebfa94e",
  "d324b497db4796fe9341579da6b7efad70d248b949305ebc15cf40ca30fbceea",
  "48d9e8678a99a0569afe55a2712eb6a791e83e11a8612d5bfdba0d80f909df3d",
  "91bcc9a81b6940cb093ed0eb071509df4c107f62eec2d1e615c9bec7c6d3d7bb",
  "8ac17de0127922f5ae6156252fcfef9e8fbdf23de4510878cd8a51873328c371",
  "1820d0a6dfd1c0511a3e260b6a7b4f4ea7281c1f01308da18a0fd86dc21ac05c",
  "bed9f866c779fd28ef5e8898b962adaf0fb9ee6bf3de1d1af9a313fa0760f8cb",
  "b14e0753c167da12cd1c524bae30e5f9b19af1f0d796b7e4d94b23833de4deb4",
  "1b9825b62507049218755c1d3a1c6df602b664133478129c0106374baaf10107",
  "7152ca991a8257f38f2377ef9edfb8bb3511dcae355fd3b8ae3b8661a0121add",
  "46101e1904f7fe3f1a8bdfe8e495856016e8f2e104a2d63970e8b0b44257fd99",
  "1754690a81240360696e2772a658abe8ce8860eeeea377afbf878e9778a6a62a",
  "02329ee6da1a8b77a5f7503365a44b73e044fb459209b719f06b61c1b47a55a2",
  "58d37018ab60994a8b69c028eb1a0d6717335c449f0c8927748b57d7bb878f66",
  "366801ddda371631eeb9054a22598499b5c4a0fbceadc487bd29a2f84f657725",
  "5ccdf27923537fcd55134d21260a0c554fcf909ca4620bc53fc93c7037ce50db",
  "d6ad12996fc604b05a9fc4ccf42853745b55b2863189e68e4083e2966431e0e2",
  "c4578399d20cf9ffe939bfc261eb92a35e0fb1632842779c615a877c702df6ca",
  "8c8f29388d1c8fcdf9c7dca31ad68965fc763b7101fea3fed488de2b9d133772",
  "5bbc295780498484893358af7293de0ac923ed845dc28127187497afaef9684b",
  "bb501561c8014d68e3be45182d52a801cbf3c531694612059d2bb7cd94e67b0b",
  "36fe02a68e46b726dc3557c423c452f20adc71985fd905236c03adc1114b122b",
  "08c901bfef04fdb02f612724e5ddc44431116c3f8e50144d79eacc3a17bb48b3",
  "e3526397548fb6e9ef5e03d7c4c7e352acd35356a604d9d9ad6f081db53fbde1",
  "84322b4d1d8b58d539655b14f21a63e96945057fcad76b3cdbf0871aae0d1b8f",
  "d2e7c0c340d7ba28d007a43a3e3a334ee2b84d1f1836579b53545bbede2a2f10",
  "e5b6c329520c4bfe13a3b5a179fce4f03e070198f3da23e3cc70b14dc8140b1f",
  "b1d3c450f7582ee8e913930822d299d68e8660609c9b954ba6204da2ceab37d9",
  "934a39d19d0c492a456061ec163fe2fcc7c359220ebf32d9ad8f275c535d3404",
  "074dfa3057bf65961017056f98607d9c30ec675d7769d5707380f2f35476fe65",
  "4dae2e2d7b0eded48d4a7adc3a3b743a12e6350550e9372fb0c73e805c0cace9",
  "650a9bfe3bb387642bc79a9cfd6d4da033ced4c3bc06b1961dba3b967e3317ce",
  "fc417bc1550b92b7c1233a14569ee570553b7bea17ad2e838bd7b2802eda960c",
  "f5c6bcb278dea5c36a34c3fd40be5655effff2bea96546dd288414794b52ad07",
  "6bbc7734342039bb6075504ab6f3340871d7380bd4af5951d3b15a78ffda8d56",
  "f0b58015e8614567a0dd019d2308ccdc90140699196601331c81615131ca5aaf",
  "6d9714568865d7f88dce91a3d0d2808b30fa5214478a679e04c789d46346c790",
  "8d0bdea70a69adf4ad4796fb897d4fbac03eb87ae30bf695fe06a4763bab56b7",
  "24887a3545411befca7e2ac8418c12e54f94bda6facdeca7ae326995c1c68496",
  "c1ae85cfe00e6275125b74a71ebe2066d04a88fde164bc44b1c663a992e887b3",
  "5456503b0a72a4730b36d83e3df1f13f91a75124a503ce063a08bfaaf4d104f5",
  "d83b24439d4e5a8f5deaabc1643d993ae8d8b0d1479ea9b6db4c983cc45af064",
  "a63756cfdb4d11081b935564a95b48a449679cbae7ff8365ea5116bf628fd8f5",
  "83a68cb8d6272bd95b81308064d63bf9414773f5eefb49890f7e2983e4bb417a",
  "f5a587ed98ca0496ef4a350926188b0de009d6f66043335714b6833349884162",
  "c8c9b0912b018c7c994d730eb065ec569a677b3d25b816dee6355a7804785f17",
  "98ac89867e905324e56f699743cb515d7b0eab1c9b51207a1ff0dbd0c4f2e77b",
  "8625249606d9dee8861abbb064b11c355214b2bb29712aeb9d5db737c54380b5",
  "38d82c5ab4565dd4810c051c1497884042e828bd1cda44ce7fb171fb0353f099",
  "f1d7c388ab4a13ef45f07e846b05da66aae434520b9838150be074effa018197",
  "099560e43409c67a8840967b5002fc7b4a4eeaa24762bcac3de5364e502da8c8",
  "10733dec0844048f430763631ea2ef55a15cca869196d1f36d6e73bb71adb738",
  "bd3bc5898c52be0d9f12c1787bf864f41c50ea53ad88b189472a8608481f200f",
  "6c3076b7590236633c7552bdbffdf5801b4b8c707b8440fe2d81c908a634322b",
  "55f1e0710679e71a984a9128c4e36f772ba02caf4e91c318094c63174cc2fcd4",
  "4139878d8fb05c9a4e0a5e502dca8f0cee6f217cb0ac175ce92400d4f90f8ca0",
  "1e4cc129a8c891746b5a2701fa95b5b07f2da754f2e3771c0691de521296dbfb",
  "875d2a11d7e30ab46fd24a3066f67d8ca0a6a70f60e0fbe6b43c34f74fa04b04",
  "97ef624ebdc50d0c76742084e578f6d4c7c65567059a0fd027be092a17aa41c3",
  "fd7ca1002b2e3254d47f5c9d4e87d6d2028776f0dc03aade365f344f2e43f6d1",
  "b750fcff91c662117d82c2ea4ce56f0c58f6835e972585b4e594c8f7f937154e",
  "f36b1847783221f693d178fa0ffd539eb59f1f6b9af5bc6941fec81310c6c4d9",
  "1cd370e9ce2dc3f1f5d5a3064035b3f8c4d8fcbbd753104cd1a271d7f3a6c98b",
  "aecc4f4fe6a2128d2b06c22f470886e21bb2c8266b9ab5702bfacb699927ce59",
  "1b16f0bf5bcf885026e014183ce874ee73f246c73641283a2426a0f3a0352f9a",
  "b2a4a07e0dffe4864d90aabe81169f508c17697aef5da2d83889a72e68f3b4d2",
  "0257f3397337e070e031f5973ede3266c0b1908690703c738f6bc22680d204d9",
  "d2926cfcf90d5d8c9acfb5d0ffdd590a95c595abe7ab6b117d881fdc24eb15b8",
  "b613bf5b6fb524078f3a7ea7fd7b402bbebab63acabbd65f7a1e44850257b971",
  "06f330bb1148f7688bafdc315a6ff808519a88ec8dfbd7ce78b9964c3c20f768",
  "193887a2dbbbdc4e7f2465bd9f49721473ae9a8eb1068f64af35feff695be5a7",
  "9c79352c02e65c0c12b639266545040a2b79f589e23e74cd89886268f01ad88f",
  "59c647253511d4c27b8f741dfd7cc9b7f6d65d4a022ece6f2946f766302cc16b",
  "6079b61c9c252aa3a2e968c922e8ee450d2a91f0d345911d0d2f750023ca1819",
  "62ccd4c13520b5362a96a141dd673547498f2b24e6c990b769fd2e92f51c3b98",
  "35859e27ed3c034c71a93d3bd17aca29970301bbdce7d13da8f8d4dab450fdc6",
  "10d829cbd90dfc6a5af635efe4f7619e8385faa9b2f558003264f4eb9d07c57c",
  "e773357298e408ddd8eeff2215c413c3a9ed512b4fa94c4550e9bff21b9eec8a",
  "b1b5cb67d055192e28be8bb622d71e8a066056c2598b932c22f4c7040f2385a8",
  "89df7dd861a08b534b09c59c9234ce4d51036c02e286329b7dfc717041422447",
  "c1dc7dd71981e6c48b8befe7d5e5999695d385609b62bbd0d5b5abbce7f115f6",
  "f9e4896a007d7a70d691477afd55060b4e4947e5aff60296ed56b7220644f4be",
  "fd1e5dfb1a4e9bb4da7d673b921693f9be6353fc642e30228a08e38fac5a4efd",
  "75788f8b5368c9863722ff7cef9ea70d1a7e738ae0e38c1eeff428eecb51a4c1",
  "10b2ed840da56d8927ce337ad44a80ea19314dd3b5bf1a882150ece304492cfc",
  "00de43ff72f9f1bc09929e26d904bbfa4b5ecfbb7035f20bb53c87e55f2fe9ad",
  "e52036e49c7c48becef3326c3008fbbabf91dc2f6d53f0a1d4598e9de0f908f6",
  "dbffec779ec374eb1b3cc1e66bcf23c50367b7d3414e1ab8dc7d3b30feb4e57a",
  "58359e1bf991dec296f84034eab895d2549548371a357c3c58eac4e3f7a50d10",
  "8f40a3d46ce07b932c7c537adb6387896524be93e923278ffa8bd910371d5e8c",
  "6106fe5e5ae564188110fb911155de5352346d08276a2f332b0e01c3c6a841b6",
  "8c65e0aa122ecefb656643b3a95a8bcd8d481a947494af75cbb16acc5a0f9d82",
  "e696814f4130a0513b5f72cc2d289f79f3bd3df01a393a633eaaf998c0aa59c6",
  "ece2509121b2f722a225d924478d70df103c902e00ee401f45fc853f681f6354",
  "6f85ee7b48a55c2e3e0e8c894f7ec5e3a9727b39550f9586b87ddd4a20940566",
  "e6dca05d83b10fa3a93744d83eae413bbb8e236aa57c07665adbeddaa7815e2b",
  "2bafc73371c405b8b29ca495ec2d3b1a9911f0a23dcb8584180d0c10058826d8",
  "38e91f5d0ddbdbe21ab01e743201509baae9e7d82b2fd85e51d1987aad7ae1c0",
  "96e418b16263b3a5581c6d9cb626c55a1b9368335049f091d451b26beecc298c",
  "3eeec5ff9a99a98c64ef73e8b0cbd7bed3ca1e67db56d04d543c0aace90f05b7",
])

// File-based persistence helpers.
// Stored in Electron's userData directory and survives localStorage clears.
interface LicenseFileData {
  tier:         LicenseTier
  key:          string | null
  activatedAt:  number | null
  plan:         BillingPeriod | null
  redeemedKeys: string[]   // tracks all keys ever used on this machine
}

declare global {
  interface Window {
    licenseFile: {
      read:  () => Promise<LicenseFileData | null>
      write: (data: LicenseFileData) => Promise<boolean>
    }
  }
}

async function readFile(): Promise<LicenseFileData | null> {
  try { return await window.licenseFile?.read() ?? null }
  catch { return null }
}

async function writeFile(data: LicenseFileData): Promise<void> {
  try { await window.licenseFile?.write(data) } catch {}
}

// localStorage fallback for a fast synchronous read on startup.
const STORAGE_KEY = 'twinmind_license_v1'

interface LicensePersistedData {
  tier:        LicenseTier
  key:         string | null
  activatedAt: number | null
  plan:        BillingPeriod | null
}

function loadLocal(): LicensePersistedData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { tier: 'free', key: null, activatedAt: null, plan: null }
    return JSON.parse(raw)
  } catch {
    return { tier: 'free', key: null, activatedAt: null, plan: null }
  }
}

function saveLocal(data: LicensePersistedData) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)) } catch {}
}

async function sha256Hex(value: string): Promise<string> {
  const data = new TextEncoder().encode(value)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(digest))
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join('')
}

// Key validation.
async function validateKey(
  key: string,
  currentActiveKey: string | null
): Promise<{ ok: boolean; reason?: string }> {
  // Simulate a brief "checking" delay for UX
  await new Promise(r => setTimeout(r, 900))

  const k = key.trim().toUpperCase()

  if (!LICENSE_KEY_PATTERN.test(k)) {
    return {
      ok: false,
      reason: 'Invalid key format. Please enter a key in TWIN-XXXX-XXXX-XXXX-XXXX format.',
    }
  }

  const keyHash = await sha256Hex(k)

  // 1. Must be a pre-issued key
  if (!VALID_KEY_HASHES.has(keyHash)) {
    return {
      ok: false,
      reason: 'Invalid key. Please double-check your key or contact pratyushdave80@gmail.com',
    }
  }

  // 2. Allow re-activating the user's OWN already-active key (e.g. after a reinstall)
  if (k === currentActiveKey) {
    return { ok: true }
  }

  // 3. Check if this key has already been redeemed on this device
  const fileData = await readFile()
  const redeemed = fileData?.redeemedKeys ?? []
  if (redeemed.includes(k)) {
    return {
      ok: false,
      reason:
        'This key has already been redeemed on this device. Each key is single-use. ' +
        'contact pratyushdave80@gmail.com to get a new key.',
    }
  }

  return { ok: true }
}

// Store interface.
interface LicenseState extends LicensePersistedData {
  isPro:           boolean
  isActivating:    boolean
  activationError: string | null

  /** Sync license from the persistent file (call once on app start). */
  syncFromFile:   () => Promise<void>
  activate:       (key: string, plan: BillingPeriod) => Promise<boolean>
  deactivate:     () => void   // fires-and-forgets the file write; state updates are synchronous
  canUse:         (feature: ProFeature) => boolean
  withinFreeLimit:(type: 'memories' | 'projects', count: number) => boolean
  clearError:     () => void
}

const initial = loadLocal()

export const useLicenseStore = create<LicenseState>((set, get) => ({
  ...initial,
  isPro:           initial.tier === 'pro',
  isActivating:    false,
  activationError: null,

  // Sync from file, called once on app mount.
  syncFromFile: async () => {
    const fileData = await readFile()
    if (!fileData || fileData.tier !== 'pro') return
    // File has a pro license; trust it because it is harder to tamper with than localStorage.
    const { tier, key, activatedAt, plan } = fileData
    saveLocal({ tier, key, activatedAt, plan })
    set({ tier, key, activatedAt, plan, isPro: true })
  },

  // Activate.
  activate: async (key, plan) => {
    set({ isActivating: true, activationError: null })

    const normalized = key.trim().toUpperCase()
    const { key: currentKey } = get()

    const result = await validateKey(normalized, currentKey)

    if (!result.ok) {
      set({ isActivating: false, activationError: result.reason ?? 'Activation failed.' })
      return false
    }

    // Persist to localStorage (fast, synchronous)
    const licenseData: LicensePersistedData = {
      tier:        'pro',
      key:         normalized,
      activatedAt: Date.now(),
      plan,
    }
    saveLocal(licenseData)

    // Persist to file so it survives localStorage clears.
    const existingFile = await readFile()
    const redeemedKeys = [...(existingFile?.redeemedKeys ?? [])]
    if (!redeemedKeys.includes(normalized)) redeemedKeys.push(normalized)
    await writeFile({ ...licenseData, redeemedKeys })

    set({ ...licenseData, isPro: true, isActivating: false })
    return true
  },

  // Activate.
  deactivate: () => {
    const deactivated: LicensePersistedData = {
      tier: 'free', key: null, activatedAt: null, plan: null,
    }
    saveLocal(deactivated)
    // Update UI immediately
    set({ ...deactivated, isPro: false })
    // Write to file in the background; keep redeemedKeys so the key cannot be reused.
    readFile().then(existingFile => {
      writeFile({ ...deactivated, redeemedKeys: existingFile?.redeemedKeys ?? [] })
    })
  },

  // Feature gating.
  canUse: (feature) => {
    const proOnly: ProFeature[] = [
      'future_self', 'past_self', 'knowledge_graph',
      'blind_spots_full', 'goal_tracker', 'advanced_insights',
      'unlimited_memories', 'unlimited_projects', 'twin_chat',
    ]
    if (!proOnly.includes(feature)) return true
    return get().tier === 'pro'
  },

  withinFreeLimit: (type, count) => {
    if (get().tier === 'pro') return true
    if (type === 'memories') return count < FREE_LIMITS.maxMemories
    if (type === 'projects') return count < FREE_LIMITS.maxProjects
    return true
  },

  clearError: () => set({ activationError: null }),
}))
