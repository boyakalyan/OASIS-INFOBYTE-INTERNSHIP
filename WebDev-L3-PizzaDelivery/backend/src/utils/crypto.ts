import { v4 as uuidv4 } from 'uuid';
export const generateUuid = (): string => uuidv4();

export function formatOrderNumber(): string {
  const now = new Date();
  const year = now.getFullYear().toString().slice(-2);
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const random = Math.floor(Math.random() * 9000) + 1000;
  return `ZP${year}${month}${day}-${random}`;
}

export function paise(rupees: number): number {
  return Math.round(rupees * 100);
}

export function rupees(paiseAmount: number): number {
  return paiseAmount / 100;
}
