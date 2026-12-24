import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

/** Carte cadeau (14,8 × 10,5 cm) : seule imprimée, à découper sur une feuille A4. */
export default function GiftCardPrint({ message, onDone }) {
  const logo = useRef(null);
  useEffect(() => {
    let on = true;
    window.addEventListener('afterprint', onDone);
    logo.current.decode().catch(() => {}).finally(() => on && window.print());
    return () => {
      on = false;
      window.removeEventListener('afterprint', onDone);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return createPortal(
    <div className="carte-print">
      <img ref={logo} src="/images/logo.png" alt="" />
      <p dir="auto" className={message.length > 140 ? 'long' : ''}>{message}</p>
      <small>FIORA · Green Carthage</small>
    </div>,
    document.body
  );
}
