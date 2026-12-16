import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Heart,
  Volume2,
  VolumeX,
  ListMusic,
  Mic2,
  Radio,
  Compass,
  Library,
  Search,
  PlayCircle,
  Plus,
  MoreHorizontal,
  Cast,
  Share2,
  Download,
  Check,
  Settings,
  Sun,
  Moon,
  Maximize2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Sliders,
  Activity,
  HelpCircle,
  Trash2,
  Copy,
  ArrowUp,
  ArrowDown,
  PanelLeft,
  Info,
  Disc3,
  Music,
  RotateCcw,
  RotateCw,
  X
} from 'lucide';

const ICONS = {
  play: Play,
  pause: Pause,
  prev: SkipBack,
  next: SkipForward,
  shuffle: Shuffle,
  repeat: Repeat,
  repeat1: Repeat1,
  heart: Heart,
  volume: Volume2,
  mute: VolumeX,
  queue: ListMusic,
  lyrics: Mic2,
  radio: Radio,
  browse: Compass,
  library: Library,
  search: Search,
  listen: PlayCircle,
  plus: Plus,
  more: MoreHorizontal,
  cast: Cast,
  share: Share2,
  download: Download,
  check: Check,
  settings: Settings,
  sun: Sun,
  moon: Moon,
  fullscreen: Maximize2,
  chevronDown: ChevronDown,
  chevronLeft: ChevronLeft,
  chevronRight: ChevronRight,
  clock: Clock,
  eq: Sliders,
  visualizer: Activity,
  help: HelpCircle,
  trash: Trash2,
  copy: Copy,
  up: ArrowUp,
  down: ArrowDown,
  sidebar: PanelLeft,
  info: Info,
  disc: Disc3,
  music: Music,
  back10: RotateCcw,
  fwd10: RotateCw,
  close: X
};

export function iconSvg(name, size = 18, extra = '') {
  const nodes = ICONS[name] || ICONS.music;
  const body = nodes
    .map(([tag, attrs]) => {
      const attrStr = Object.entries(attrs)
        .map(([k, v]) => `${k}="${String(v)}"`)
        .join(' ');
      return `<${tag} ${attrStr}></${tag}>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${body}</svg>`;
}

export function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
