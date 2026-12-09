// Preguntas frecuentes: se muestran en la web y se publican como datos estructurados (FAQPage)
// en el prerender. Escritas pensando en lo que la gente busca en Google.
export const FAQ = [
  {
    q: '¿Es seguro ejecutar el archivo .bat o .command?',
    a: 'Sí. Es un archivo de texto plano que puedes abrir con el Bloc de notas y leer antes de usarlo. Solo usa comandos del propio sistema (start, open, xdg-open) para abrir tus webs y programas. No pide permisos de administrador ni descarga nada de internet.',
  },
  {
    q: '¿Por qué Windows dice «Publicador desconocido»?',
    a: 'Windows avisa con cualquier archivo descargado que no tenga firma digital, y los .bat no se pueden firmar. Pulsa «Ejecutar» y desmarca «Preguntar siempre». Si prefieres que no aparezca nunca, copia el código desde «Ver código», pégalo en el Bloc de notas y guárdalo como .bat.',
  },
  {
    q: '¿Cómo hago que se abra solo al encender el ordenador?',
    a: 'En Windows, pulsa Win + R, escribe shell:startup y copia ahí tu .bat. En macOS, ve a Ajustes del Sistema → General → Ítems de inicio y añade tu .command. En Linux, añádelo a las «Aplicaciones al inicio» de tu escritorio.',
  },
  {
    q: '¿Puedo abrir cada web en un navegador distinto y en un orden concreto?',
    a: 'Sí. Cada web tiene su selector de navegador (Chrome, Edge, Brave, Firefox, Arc, Opera o el predeterminado) y puedes arrastrarlas para elegir el orden en que se abren las pestañas.',
  },
  {
    q: '¿Funciona en Mac y en Linux?',
    a: 'Sí. Elige tu sistema y descargarás un .command para macOS o un .sh para Linux. También hay una versión en Python que funciona en los tres sistemas.',
  },
  {
    q: '¿Guardáis mis webs o mis rutinas?',
    a: 'No. Tus rutinas se guardan solo en tu navegador. Solo recogemos estadísticas anónimas (por ejemplo, cuántas descargas hay o qué dominios son populares), sin cookies y sin guardar tu IP.',
  },
  {
    q: '¿Es gratis?',
    a: 'Sí, es gratis y no necesitas registrarte. Si te falta una app, nos lo dices en el formulario y te la configuramos.',
  },
];

export const HOW_IT_WORKS = [
  { title: 'Elige tus webs y apps', text: 'Añade las páginas que abres cada día, su navegador y su orden, y marca tus programas.' },
  { title: 'Descarga tu script', text: 'Un archivo ligero de texto (.bat, .command, .sh o .py) que puedes leer antes de usar.' },
  { title: 'Doble clic y a trabajar', text: 'Se abre todo tu entorno de una vez. Ponlo en el inicio y se abrirá solo al encender el ordenador.' },
];
