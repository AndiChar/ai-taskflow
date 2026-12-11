'use client';

import { useRef, useEffect } from 'react';

interface AutoSizeTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  minRows?: number;
  maxRows?: number;
}

export const AutoSizeTextarea = ({
  minRows = 1,
  maxRows = 10,
  style,
  value,
  ...props
}: AutoSizeTextareaProps) => {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  const resize = () => {
    const el = ref.current;
    if (!el) return;

    el.style.height = 'auto'; // сброс, чтобы scrollHeight показал реальный размер
    const lineHeight = parseFloat(getComputedStyle(el).lineHeight) || 22;
    const maxHeight = lineHeight * maxRows;

    if (el.scrollHeight > maxHeight) {
      el.style.height = `${maxHeight}px`;
      el.style.overflowY = 'auto';   // больше 10 строк — скроллим внутри поля
    } else {
      el.style.height = `${el.scrollHeight}px`;
      el.style.overflowY = 'hidden';
    }
  };

  // Срабатывает на ЛЮБОЕ изменение value:
  // и когда пользователь печатает, и когда handleSend делает setInputText('')
  useEffect(() => {
    resize();
  }, [value]);

  return (
    <textarea
      ref={ref}
      value={value}
      {...props}
      onChange={props.onChange}
      style={{ ...style, resize: 'none' }}
      rows={minRows}
    />
  );
};
