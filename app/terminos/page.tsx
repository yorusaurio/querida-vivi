import Link from "next/link";
import { DrawnHeading, LetterSheet, SketchPage, sketchInk } from "@/components/layout/sketch";

export const metadata = { title: "Términos y condiciones" };

const mailClass = "text-wine underline decoration-raspberry decoration-2 underline-offset-4";

export default function TermsPage() {
  return (
    <SketchPage width="reading">
      <LetterSheet>
        <DrawnHeading>Términos y condiciones</DrawnHeading>
        <p className="mt-4 text-sm text-wine/60">Vigentes desde el 10 de diciembre de 2026.</p>
        <div className="mt-6 grid gap-5 text-base leading-7 text-wine/80">
          <p>
            Estas condiciones regulan el tratamiento de datos personales en Querida Vivi y el uso de este espacio privado, destinado a dejar cartas, fotografías y videos a Viviana. Al crear una cuenta, usted las acepta.
          </p>

          <h2 className="font-serif text-2xl leading-tight text-wine">Responsable</h2>
          <p>
            El responsable del tratamiento es Sebastián, quien administra este espacio. Puede dirigirse a él en{" "}
            <a href="mailto:sebastian1987102@gmail.com" className={mailClass}>
              sebastian1987102@gmail.com
            </a>
            . No existe una empresa distinta ni un banco de datos comercial asociado a este sitio.
          </p>

          <h2 className="font-serif text-2xl leading-tight text-wine">Normativa</h2>
          <p>
            El tratamiento se rige por la Ley N.° 29733, Ley de Protección de Datos Personales, su reglamento aprobado por el Decreto Supremo N.° 003-2013-JUS, y las normas que las modifican o reemplazan. La autoridad de control es la Autoridad Nacional de Protección de Datos Personales.
          </p>

          <h2 className="font-serif text-2xl leading-tight text-wine">Datos que se tratan</h2>
          <p>Según lo que usted utilice, el espacio puede tratar:</p>
          <ul className="grid list-disc gap-2 pl-5">
            <li>Nombre, apellido y correo de la cuenta.</li>
            <li>La contraseña, conservada de forma protegida por el servicio de autenticación y no en texto legible.</li>
            <li>La imagen de perfil o el avatar elegido.</li>
            <li>El texto de las cartas, su estado, su fecha y el color de papel.</li>
            <li>Las fotografías y los videos que usted adjunte.</li>
            <li>Las consultas, sugerencias o quejas que envíe por el buzón privado, y los reportes sobre una carta.</li>
            <li>La cookie de sesión, necesaria para mantenerle dentro de su cuenta, y registros técnicos para limitar abusos.</li>
          </ul>
          <p>No se piden documentos de identidad, teléfono ni ubicación. No hay cookies de publicidad ni de medición de audiencia.</p>

          <h2 className="font-serif text-2xl leading-tight text-wine">Finalidad y consentimiento</h2>
          <p>
            Los datos se usan solo para crear y custodiar su cuenta, mostrar sus cartas a Viviana cuando usted las publica, atender una consulta o un reporte, y proteger el espacio frente a usos indebidos. La base es su consentimiento, prestado al registrarse y, para cada archivo, al subirlo. No se usan para publicidad ni se venden.
          </p>
          <p>
            Una fotografía, un video o el texto de una carta pueden revelar datos de usted o de otra persona, incluso datos sensibles. Usted declara que tiene una base legítima para incluirlos en este espacio privado. Querida Vivi no está abierto al público.
          </p>

          <h2 className="font-serif text-2xl leading-tight text-wine">Quién accede</h2>
          <p>
            Usted accede a sus propios datos. Viviana accede a la carta solo después de que usted la publica. Quien administra el espacio accede a lo necesario para la moderación, la seguridad, los reportes y el buzón de consultas. Los demás participantes no tienen acceso a sus mensajes.
          </p>

          <h2 className="font-serif text-2xl leading-tight text-wine">Encargado y transferencia</h2>
          <p>
            La cuenta, la base de datos y los archivos se alojan en Supabase, que actúa como encargado del tratamiento y puede procesarlos fuera del Perú. Esa transferencia es necesaria para que el espacio funcione y queda cubierta por el consentimiento que usted presta al crear la cuenta. El encargado no está autorizado a usar los datos para una finalidad distinta.
          </p>

          <h2 className="font-serif text-2xl leading-tight text-wine">Conservación</h2>
          <p>
            Los datos se conservan mientras su cuenta exista y este espacio siga destinado a las cartas para Viviana. Cuando dejen de ser necesarios para esa finalidad, se suprimen o se disocian, salvo que una obligación legal exija guardarlos por más tiempo.
          </p>

          <h2 className="font-serif text-2xl leading-tight text-wine">Sus derechos</h2>
          <p>Conforme a los artículos 19 al 22 y 24 de la Ley N.° 29733, usted puede solicitar:</p>
          <ul className="grid list-disc gap-2 pl-5">
            <li>Acceso a los datos que se tratan sobre usted y a la finalidad de ese tratamiento.</li>
            <li>Actualización, inclusión o rectificación cuando un dato sea inexacto o incompleto.</li>
            <li>Supresión, cuando el dato ya no sea necesario, sea falso o usted retire el consentimiento.</li>
            <li>Oposición al tratamiento, o que se impida su suministro, cuando exista un motivo legítimo.</li>
          </ul>
          <p>
            Si la solicitud se deniega en todo o en parte, usted puede reclamar ante la Autoridad Nacional de Protección de Datos Personales o acudir al Poder Judicial por la acción de hábeas data.
          </p>

          <h2 className="font-serif text-2xl leading-tight text-wine">Cómo ejercerlos</h2>
          <p>
            Envíe su pedido a{" "}
            <a href="mailto:sebastian1987102@gmail.com" className={mailClass}>
              sebastian1987102@gmail.com
            </a>
            . Indique el correo con el que se registró, el derecho que ejerce y, si corresponde, qué dato debe corregirse o suprimirse. Para eliminar la cuenta, pida expresamente la supresión. Esa supresión alcanza la cuenta, el perfil, los borradores, los archivos, las consultas y las cartas publicadas, salvo que una norma obligue a conservar algún registro.
          </p>
          <p>La respuesta se dará en los plazos del reglamento de la Ley N.° 29733. Puede acreditar su identidad si el pedido lo requiere.</p>

          <h2 className="font-serif text-2xl leading-tight text-wine">Mensajes que no se admiten</h2>
          <p>
            Este espacio es para Viviana. No se admite un mensaje malintencionado, ofensivo, amenazante, humillante o que la hostigue, intimide o dañe, ni un mensaje o archivo con ese fin dirigido a otra persona.
          </p>
          <p>
            Quien administra Querida Vivi se reserva el derecho de ocultar o eliminar ese mensaje, y de suspender o eliminar la cuenta de quien lo envía. La medida puede adoptarse de inmediato, de oficio o a partir de un reporte, para evitar que el contenido llegue a Viviana o permanezca a su alcance. Puede conservarse lo necesario para acreditar lo ocurrido.
          </p>
          <p>
            Esa reserva se apoya en estas condiciones, aceptadas al crear la cuenta; en la prohibición de ejercer un derecho de forma abusiva, prevista en el artículo II del Título Preliminar del Código Civil; y en la protección de la dignidad, el honor, la buena reputación y la intimidad, reconocida en los artículos 1 y 2 de la Constitución. La medida del espacio no reemplaza una denuncia ante la autoridad si la conducta también constituye una infracción o un delito.
          </p>
          <p>
            Si considera que la suspensión o la eliminación fue un error, puede escribir a{" "}
            <a href="mailto:sebastian1987102@gmail.com" className={mailClass}>
              sebastian1987102@gmail.com
            </a>
            .
          </p>

          <h2 className="font-serif text-2xl leading-tight text-wine">Seguridad</h2>
          <p>
            El acceso está limitado por el rol de cada cuenta. Las cartas no se publican en una página abierta. Estas medidas reducen el riesgo, pero ningún sistema conectado a internet puede prometer una seguridad absoluta.
          </p>

          <h2 className="font-serif text-2xl leading-tight text-wine">Cambios</h2>
          <p>
            Si estas condiciones cambian, la versión vigente será la publicada en esta página. Seguir usando la cuenta después de un cambio implica que usted conoce el texto nuevo. Puede retirar su consentimiento pidiendo la supresión de la cuenta.
          </p>
        </div>
        <Link href="/" className={`${sketchInk} mt-8 inline-flex min-h-11 items-center justify-center px-4 text-sm font-medium hover:bg-[#fff3ea]`}>
          Volver al inicio
        </Link>
      </LetterSheet>
    </SketchPage>
  );
}
