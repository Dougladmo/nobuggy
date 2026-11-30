'use client';

import { useEffect } from 'react';
import { montarChat } from './chat';

const MontarChat = () => {
  useEffect(() => montarChat(true), []);
  useEffect(() => {
    document.documentElement.classList.add('tela-chat');
    return () => document.documentElement.classList.remove('tela-chat');
  }, []);
  return null;
};

export default MontarChat;
