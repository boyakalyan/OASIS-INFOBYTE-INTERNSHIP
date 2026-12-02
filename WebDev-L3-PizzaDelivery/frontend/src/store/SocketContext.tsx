import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import { io, type Socket } from 'socket.io-client';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from './AuthContext';
import type { Order } from '../types';

export type ConnectionState = 'connected' | 'reconnecting' | 'disconnected';

interface ToastMessage {
  id: string;
  title: string;
  body: string;
  tone: 'info' | 'success' | 'warning';
}

interface SocketContextValue {
  connectionState: ConnectionState;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (title: string, body: string, tone?: 'info' | 'success' | 'warning') => void;
  lastOrderEvent: { orderId: string; status: string; order?: Order } | null;
}

const SocketContext = createContext<SocketContextValue | null>(null);

export function SocketProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [connectionState, setConnectionState] = useState<ConnectionState>('disconnected');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [lastOrderEvent, setLastOrderEvent] = useState<{ orderId: string; status: string; order?: Order } | null>(null);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((title: string, body: string, tone: 'info' | 'success' | 'warning' = 'info') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, title, body, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5500);
  }, []);

  useEffect(() => {
    if (!user) {
      setConnectionState('disconnected');
      return;
    }

    const socket: Socket = io('/', {
      withCredentials: true,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1200,
    });

    socket.on('connect', () => {
      setConnectionState('connected');
    });

    socket.io.on('reconnect_attempt', () => {
      setConnectionState('reconnecting');
    });

    socket.on('disconnect', () => {
      setConnectionState('disconnected');
    });

    socket.on('connect_error', () => {
      setConnectionState('reconnecting');
    });

    socket.on('order_update', (payload: { orderId: string; status: string; order?: Order }) => {
      setLastOrderEvent(payload);
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
      void queryClient.invalidateQueries({ queryKey: ['order', payload.orderId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });

      const label = payload.status.replace(/_/g, ' ');
      pushToast(
        'Order Status Updated',
        `Order ${payload.order?.order_number ? `#${payload.order.order_number}` : ''} is now ${label}.`,
        payload.status === 'rejected' ? 'warning' : 'success'
      );
    });

    socket.on('new_order', (order: Order) => {
      void queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      pushToast('New Order Received', `#${order.order_number} from ${order.customer_name || 'Customer'}`, 'info');
    });

    socket.on('product_availability', () => {
      void queryClient.invalidateQueries({ queryKey: ['products'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-products'] });
    });

    socket.on('catalog_update', () => {
      void queryClient.invalidateQueries({ queryKey: ['products'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-products'] });
    });

    return () => {
      socket.disconnect();
    };
  }, [user, queryClient, pushToast]);

  return (
    <SocketContext.Provider value={{ connectionState, toasts, dismissToast, pushToast, lastOrderEvent }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used inside SocketProvider');
  return ctx;
}
