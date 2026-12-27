import { useEffect, useEffectEvent } from 'react';
import { NavigationType, useLocation, useNavigationType } from 'react-router';
import { focusField } from '../lib/forms';

/** Lo que hace cada pantalla del panel al abrirse: el título de la pestaña, arriba de todo y el foco en el contenido. */
export function usePanelPage(title: string): void {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();

  const onOpen = useEffectEvent(() => {
    // La SPA no vuelve sola arriba al cambiar de ruta.
    window.scrollTo(0, 0);
    // preventScroll: el contenedor es más alto que la pantalla y enfocarlo correría la página.
    if (navigationType !== NavigationType.Pop) focusField('contenido', { preventScroll: true });
  });

  // Solo con otra ruta: en el listado, buscar también navega, y el foco se iría del campo a mitad de una palabra.
  useEffect(() => {
    onOpen();
  }, [pathname]);

  useEffect(() => {
    document.title = `${title} | Scaps`;
    return () => {
      document.title = 'Scaps';
    };
  }, [title]);
}
