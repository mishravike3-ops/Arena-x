import heroArenaImg from '../assets/images/hero_esports_arena_1798018093216.jpg';
import trophyStageImg from '../assets/images/tournament_trophy_stage_1798018096569.jpg';
import defaultAvatarImg from '../assets/images/player_avatar_studio_1798018095713.jpg';
import type { PaymentSettings } from '../types/domain';

export const BRAND_LOGO_URL = '/assets/aistudio/IMG-20261226-WA0018_03a0342f.webp';

export const ASSETS = {
  heroArena: heroArenaImg,
  freeFireCard: '/assets/aistudio/IMG_332ba59e-d766-4cb5-83c8-77452eebd44a_522bc37d.jpg',
  bgmiCard: '/assets/aistudio/IMG_03043c93-465b-42cf-a235-d2c36ac40ec7_56f96bc5.jpg',
  trophyStage: trophyStageImg,
  defaultAvatar: defaultAvatarImg,
} as const;

export interface RoomBannerPreset {
  id: string;
  label: string;
  game: 'Free Fire' | 'BGMI';
  format: 'Solo' | 'Duo' | 'Squad' | '1v1' | '2v2' | '4v4' | 'TDM';
  url: string;
}

export const ROOM_BANNER_PRESETS: RoomBannerPreset[] = [
  {
    id: 'ff-bermuda',
    label: 'Free Fire · Bermuda',
    game: 'Free Fire',
    format: 'Squad',
    url: '/assets/aistudio/IMG_332ba59e-d766-4cb5-83c8-77452eebd44a_522bc37d.jpg',
  },
  {
    id: 'ff-1v1-wolf',
    label: 'Free Fire · 1v1 Lone Wolf',
    game: 'Free Fire',
    format: '1v1',
    url: '/assets/aistudio/IMG_eb2df476-3f41-4d75-b29b-107c9b7a6793_bde25f21.jpg',
  },
  {
    id: 'ff-1v1-custom',
    label: 'Free Fire · 1v1 Custom',
    game: 'Free Fire',
    format: '1v1',
    url: '/assets/aistudio/IMG_59d9eb8e-d493-4726-9d7c-4073b7f2a162_2ba05a30.jpg',
  },
  {
    id: 'ff-2v2',
    label: 'Free Fire · 2v2',
    game: 'Free Fire',
    format: '2v2',
    url: '/assets/aistudio/dd402141b9ca441d867d6f9c37c23c6a_c63d3d73.jpg',
  },
  {
    id: 'ff-4v4',
    label: 'Free Fire · 4v4',
    game: 'Free Fire',
    format: '4v4',
    url: '/assets/aistudio/IMG_c9b87eca-11a8-4cb8-838f-2127532cd980_17dab168.jpg',
  },
  {
    id: 'bgmi-classic',
    label: 'BGMI · Classic',
    game: 'BGMI',
    format: 'Squad',
    url: '/assets/aistudio/IMG_03043c93-465b-42cf-a235-d2c36ac40ec7_56f96bc5.jpg',
  },
  {
    id: 'bgmi-1v1-tdm',
    label: 'BGMI · 1v1 TDM',
    game: 'BGMI',
    format: '1v1',
    url: '/assets/aistudio/IMG_1ac220e9-8e6e-436b-8e2e-77d2dca726f6_9a7a546c.jpg',
  },
  {
    id: 'bgmi-tdm',
    label: 'BGMI · TDM Room',
    game: 'BGMI',
    format: 'TDM',
    url: '/assets/aistudio/IMG_e6cb2fb4-b32a-4f9c-8f90-d274443f07b0_58fcedc4.jpg',
  },
];

export const CURRENCY_SYMBOL = '';
export const CURRENCY_CODE = 'INR';
export const COIN_LABEL = 'Coin';
export const COIN_LABEL_PLURAL = 'Coins';

export const BRAND_NAME = 'Dosti Esports';
export const SUPPORT_EMAIL = 'dostiapp3@gmail.com';
export const SUPPORT_PHONE_DISPLAY = '+91 96657 21873';
export const SUPPORT_WHATSAPP_URL = 'https://wa.me/919665721873';

export const DEFAULT_PAYMENT_SETTINGS: PaymentSettings = {
  upiId: '9665721873-2@nyes',
  accountName: 'VITTHAL UTTAMRAO BHISE',
  qrImageUrl: '/assets/aistudio/IMG-20261222-WA0000_d74a365b.jpg',
  minDeposit: 50,
  minWithdrawal: 100,
  note: 'Scan the QR code, complete the payment using any UPI app (1 Coin = ₹1), and submit the UTR reference ID for verification.',
};

export const FIRESTORE_COLLECTIONS = {
  users: 'users',
  tournaments: 'tournaments',
  registrations: 'registrations',
  wallets: 'wallets',
  transactions: 'transactions',
  deposits: 'deposits',
  withdrawals: 'withdrawals',
  matchRooms: 'matchRooms',
  matchResults: 'matchResults',
  admins: 'admins',
  settings: 'settings',
} as const;

export function formatCoinNumber(amount: number, showDecimals = false): string {
  return amount.toLocaleString('en-IN', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  });
}

export function formatCurrency(amount: number): string {
  const unit = amount === 1 ? COIN_LABEL : COIN_LABEL_PLURAL;
  return `${formatCoinNumber(amount, true)} ${unit}`;
}

export function formatCurrencyCompact(amount: number): string {
  const unit = amount === 1 ? COIN_LABEL : COIN_LABEL_PLURAL;
  return `${formatCoinNumber(amount, false)} ${unit}`;
}

export function getStatusLabel(status: string): string {
  switch (status) {
    case 'live':
      return 'Live';
    case 'upcoming':
      return 'Upcoming';
    case 'completed':
      return 'Completed';
    case 'confirmed':
      return 'Confirmed';
    case 'checked_in':
      return 'Checked In';
    case 'cancelled':
      return 'Cancelled';
    case 'pending':
      return 'Pending';
    case 'processing':
      return 'Processing';
    case 'approved':
      return 'Approved';
    case 'rejected':
      return 'Rejected';
    case 'failed':
      return 'Failed';
    default:
      return status;
  }
}

export function getStatusColorClass(status: string): string {
  switch (status) {
    case 'live':
    case 'confirmed':
    case 'approved':
    case 'completed':
      return 'text-emerald-400';
    case 'upcoming':
    case 'pending':
    case 'processing':
    case 'checked_in':
      return 'text-[#e5b143]';
    case 'rejected':
    case 'failed':
    case 'cancelled':
      return 'text-red-400';
    default:
      return 'text-zinc-400';
  }
}
