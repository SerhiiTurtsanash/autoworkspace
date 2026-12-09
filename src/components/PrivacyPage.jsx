// Política de privacidad (/privacidad). Datos del responsable en src/content/legal.js.
import React, { useEffect } from 'react';
import { ArrowLeft, Zap } from 'lucide-react';
import { OWNER, PRIVACY_UPDATED, LEADS_RETENTION_MONTHS } from '../content/legal';

const Mail = () => <a className="text-emerald-400 hover:underline" href={`mailto:${OWNER.email}`}>{OWNER.email}</a>;

function Section({ title, children }) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold text-white">{title}</h2>
      <div className="space-y-2 text-sm leading-relaxed text-slate-300">{children}</div>
    </section>
  );
}

export function PrivacyPage() {
  useEffect(() => { document.title = 'Política de privacidad · AutoWorkspace'; }, []);

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-800/80">
        <nav className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
          <a href="/" className="flex items-center gap-2 font-semibold text-white">
            <span className="grid h-7 w-7 place-items-center rounded-md bg-emerald-500 text-slate-950"><Zap className="h-4 w-4" fill="currentColor" /></span>
            AutoWorkspace
          </a>
          <a href="/" className="btn-ghost"><ArrowLeft className="h-4 w-4" />Volver</a>
        </nav>
      </header>

      <main className="mx-auto max-w-3xl space-y-8 px-4 py-10">
        <div>
          <h1 className="text-2xl font-bold text-white">Política de privacidad</h1>
          <p className="mt-1 text-xs text-slate-500">Última actualización: {PRIVACY_UPDATED}</p>
          <p className="mt-4 text-sm leading-relaxed text-slate-300">
            En resumen: tus rutinas no salen de tu navegador, no usamos cookies de seguimiento ni guardamos tu IP,
            y tu email solo lo tenemos si nos lo das en el formulario, para responderte.
          </p>
        </div>

        <Section title="1. Responsable">
          <p>{OWNER.name} · Contacto: <Mail /></p>
        </Section>

        <Section title="2. Qué datos tratamos y para qué">
          <p><strong className="text-slate-100">Formulario «¿Te falta alguna app?»</strong>: tu email, la app que pides, el comentario
            (si lo escribes), tu sistema operativo y la fecha en que diste tu consentimiento. Los usamos <em>solo</em> para
            responderte y configurar la app que pides.<br />
            Base legal: tu consentimiento (art. 6.1.a RGPD), que puedes retirar cuando quieras.<br />
            Conservación: hasta atender tu petición y, como máximo, {LEADS_RETENTION_MONTHS} meses; después se borran automáticamente.</p>
          <p><strong className="text-slate-100">Tus rutinas</strong> (webs, apps, rutas y carpetas): se guardan solo en tu navegador
            (almacenamiento local). No se envían a nuestro servidor.</p>
          <p><strong className="text-slate-100">Estadísticas de uso</strong>: contamos de forma agregada las visitas, las descargas, el sistema operativo,
            las apps del catálogo elegidas, el navegador, el idioma, el tipo de dispositivo y la web de procedencia. De las webs que añades
            solo contamos el dominio (p. ej. «github.com»), nunca la dirección completa, y descartamos las direcciones privadas.
            No usamos cookies, no guardamos tu IP ni creamos un perfil tuyo.<br />
            Base legal: interés legítimo en saber si la herramienta es útil y mejorarla (art. 6.1.f RGPD).</p>
        </Section>

        <Section title="3. Almacenamiento en tu navegador">
          <p>No usamos cookies. Usamos el almacenamiento local de tu navegador para que la web funcione:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li><code className="text-xs">aw_draft</code> y <code className="text-xs">aw_saved_routines</code>: tu rutina en curso y las que guardas.</li>
            <li><code className="text-xs">aw_tutorial_done</code>: para no enseñarte el tutorial cada vez.</li>
            <li><code className="text-xs">aw_sid</code> (solo durante la sesión de la pestaña) y <code className="text-xs">aw_seen</code>: para no contar dos veces la misma visita y
              saber si alguien vuelve. No contienen datos personales ni sirven para identificarte.</li>
          </ul>
          <p>Puedes borrarlos cuando quieras desde los ajustes de tu navegador.</p>
        </Section>

        <Section title="4. Con quién se comparten">
          <p>No vendemos ni cedemos tus datos. Para que la web funcione usamos dos proveedores, que actúan como encargados del tratamiento:
            <strong className="text-slate-100"> Railway</strong> (alojamiento del servidor) y <strong className="text-slate-100">Cloudflare</strong> (entrega
            de la web y protección contra ataques). Pueden procesar datos técnicos, como tu IP, solo para servir la web. Pueden estar
            fuera del Espacio Económico Europeo, con las garantías que exige el RGPD (cláusulas contractuales tipo o el Marco de
            Privacidad de Datos UE-EE. UU.).</p>
        </Section>

        <Section title="5. Tus derechos">
          <p>Puedes pedir acceso, rectificación, supresión, oposición, limitación o portabilidad de tus datos, y retirar tu
            consentimiento, escribiendo a <Mail />. Te respondemos en un plazo máximo de un mes.</p>
          <p>Si crees que no hemos atendido bien tu solicitud, puedes reclamar ante la Agencia Española de Protección de Datos
            (<a className="text-emerald-400 hover:underline" href="https://www.aepd.es" target="_blank" rel="noopener noreferrer">aepd.es</a>).</p>
        </Section>

        <Section title="6. Menores">
          <p>El formulario no está dirigido a menores de 14 años. Si lo eres, no nos envíes tus datos.</p>
        </Section>

        <Section title="7. Cambios">
          <p>Si cambiamos esta política, actualizaremos la fecha de arriba. Si el cambio es importante, lo indicaremos en la web.</p>
        </Section>
      </main>
    </div>
  );
}
