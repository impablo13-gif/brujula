const methods={
  choice:['Lee la situación y elige una respuesta.','Pulsa Comprobar para saber qué ocurre.'],
  chart:['Compara las barras y sus valores.','Elige la respuesta que encaja con los datos.'],
  pairs:['Escoge una pareja para cada pista.','Comprueba tus relaciones y revisa las marcadas.'],
  evidence:['Selecciona exactamente dos pistas.','Comprueba si juntas explican la situación.'],
  order:['Mueve las tarjetas con los botones de subir y bajar.','Comprueba el orden cuando estén colocadas.'],
  fraction:['Toca las piezas que quieres activar.','Comprueba si representan la fracción del reto.'],
  grid:['Localiza la salida y sigue las indicaciones.','Marca una casilla y comprueba el destino.'],
  robot:['Añade o cambia los bloques de movimiento.','Ejecuta el programa y comprueba si llegas a la meta.'],
  experiment:['Predice qué hará cada objeto y pulsa Probar en agua.','Compara tus predicciones con lo que observas.'],
  maker:['Usa las herramientas para crear tu proyecto.','Ponle nombre y pulsa Guardar y completar.']
};

const goals={
  datos:'La estación acaba de recibir nuevos datos. Usa el gráfico para averiguar qué registró.',
  'laboratorio-fuerzas':'Investiga cómo cambia el movimiento de un carrito cuando cambian sus condiciones.',
  archivo:'En el archivo hay pistas de distintas épocas. Relaciona cada una con la pregunta que puede aclarar.',
  mapas:'Elige las referencias del mapa que te permitirán orientarte durante el viaje.',
  'robot-rescate':'Una baliza espera ayuda. Traza un recorrido que lleve el robot hasta ella.',
  comic:'Cuenta una aventura en tres viñetas usando tu propio dibujo.',
  coartadas:'Hay versiones distintas de un suceso. Busca qué pista permite contrastar cada afirmación.',
  relevos:'Prepara un relevo en el que todo el equipo pueda participar.',
  'taller-relato':'Escribe una escena en la que una decisión cambie el rumbo de la aventura.',
  suministros:'Prepara los suministros de la expedición y averigua cuántos necesitas.',
  fracciones:'El puente está por terminar. Activa solo la parte que necesita la expedición.',
  flotacion:'En el laboratorio vas a probar qué objetos se mantienen a flote.',
  humedal:'Ponte en la piel de quien investiga un humedal. Explora sus notas de campo y decide cómo comprobar una idea.',
  cronologia:'Las huellas del pasado se han mezclado. Colócalas en una línea del tiempo.',
  fuentes:'Examina documentos y objetos para descubrir qué nos cuentan del pasado.',
  coordenadas:'Tu equipo tiene una ruta anotada. Llévalo a la casilla de llegada.',
  rutas:'Lee las indicaciones del mapa para resolver una pregunta del viaje.',
  robot:'Programa los movimientos de un robot y guíalo hasta su destino.',
  depurar:'El robot se ha desviado. Encuentra dónde falla su programa y corrígelo.',
  dibujo:'Diseña un cartel que cuente algo sobre tu expedición.',
  musica:'Compón una melodía corta, pruébala y guárdala en tu taller.',
  faro:'Algo raro ocurrió junto al faro. Cruza las pistas para aclararlo.',
  mensaje:'Reconstruye la secuencia que permite entender un mensaje incompleto.',
  pase:'Mira cómo están colocados los jugadores y encuentra una buena línea de pase.',
  movimiento:'Organiza un reto en el que se mueva todo el equipo.',
  lectura:'Lee el mensaje del guardián y localiza las pistas que lo explican.',
  ingles:'Descifra un mensaje de exploración siguiendo las pistas escritas en inglés.'
};

const workshopSteps={
  musica:['Elige una nota o un silencio en cada paso.','Prueba tu melodía y guárdala para terminar.'],
  'taller-relato':['Escribe tu escena en el cuaderno.','Ponle nombre y guarda tu relato.'],
  dibujo:['Elige un color y dibuja en el lienzo.','Ponle un título y guarda tu cartel.'],
  comic:['Dibuja una parte de la historia en cada viñeta.','Ponle un título y guarda el cómic.'],
  humedal:['Abre las notas de campo para observar el humedal.','Elige qué investigarías y pulsa Comprobar.']
};

export function gameGuide(activity) {
  const objective=goals[activity.id];
  const steps=workshopSteps[activity.id]??methods[activity.type];
  return {objective,steps,text:[objective,...steps].join(' ')};
}

export const places=[
  {id:'orilla',name:'Orilla',notes:[
    'En una misma orilla puede haber barro, piedras y refugios. Anota dónde miras para poder volver al mismo sitio.',
    'Un termómetro mide la temperatura en el lugar y el momento en que lo usas. Distintas lecturas pueden depender de varios factores.',
    'Una observación describe un sitio en un momento concreto. El humedal puede cambiar de un día al siguiente.'
  ]},
  {id:'charca',name:'Charca',notes:[
    'Cuando cambia el nivel del agua, cambia también el espacio que tienen los seres vivos del humedal.',
    'Una parte de la charca recibe sol y otra queda bajo los juncos. Al comparar dos sitios, decide qué quieres cambiar.',
    'Las charcas cercanas pueden tener tamaños y condiciones diferentes. Anotar en cuál observaste ayuda a interpretar los datos.'
  ]},
  {id:'juncos',name:'Juncos',notes:[
    'Los animales no siempre se ven a la primera. Buscar en varios lugares permite observar una parte mayor del humedal.',
    'Los juncos proyectan sombra en distintas direcciones a lo largo del día. Comprueba qué estás comparando.',
    'El tiempo atmosférico y la hora pueden cambiar entre visitas. Escribe las condiciones junto a cada medición.'
  ]}
];
