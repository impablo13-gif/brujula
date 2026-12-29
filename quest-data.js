// Contenido de la aventura: juegos, regiones, criaturas, tienda, palabras y preguntas de los duelos.
export const games = {
  carrera:{title:'Corre que te pillo',icon:'🏃',fun:true,how:'Toca para saltar los cactus. ¡Toca otra vez en el aire para dar un doble salto!'},
  torre:{title:'Torre hasta el cielo',icon:'🏗️',fun:true,how:'Suelta cada bloque justo encima del anterior. Lo que sobresale se cae.'},
  frutas:{title:'Fiesta de frutas',icon:'🍓',fun:true,how:'Cambia dos frutas vecinas para juntar tres iguales. Con cuatro en línea consigues una bomba.'},
  comeluces:{title:'Comeluces',icon:'👻',fun:true,how:'Recoge todas las luces sin que te pillen los fantasmas. ¡Con un rayo eres tú quien los persigue!'},
  serpiente:{title:'Serpiente glotona',icon:'🐍',fun:true,how:'Come fruta para crecer. No choques contigo ni con las rocas. Los bordes te llevan al otro lado.'},
  bloques:{title:'Rompebloques',icon:'🧱',fun:true,how:'Mueve la pala para que la bola no se caiga. Recoge los regalos que sueltan los bloques.'},
  fusion:{title:'Fusión de criaturas',icon:'🥚',fun:true,how:'Desliza para juntar dos criaturas iguales: se convierten en otra nueva.'},
  cortafrutas:{title:'Ninja de la fruta',icon:'🍉',fun:true,how:'Desliza el dedo para cortar la fruta que vuela. ¡No toques las bombas!'},
  cruce:{title:'¡Cruza si puedes!',icon:'🚗',fun:true,how:'Llega al otro lado sin que te atropellen. En el río, súbete a los troncos.'},
  nubes:{title:'Salto a las nubes',icon:'☁️',fun:true,how:'Rebotas tú solo: muévete a los lados para caer en las nubes y subir hasta la bandera. ¡Las setas dan un supersalto!'},
  tirachinas:{title:'Tirachinas',icon:'🎯',fun:true,how:'Tira hacia atrás de la bola, apunta y suelta. ¡Derriba a todos los monstruos!'},
  cohete:{title:'Cohete loco',icon:'🚀',fun:true,how:'Cada toque da un empujón hacia arriba. Pasa por los huecos sin chocar.'},
  naves:{title:'Batalla espacial',icon:'🛸',fun:true,how:'Tu nave dispara sola. Muévete para apuntar y esquiva los rayos.'},
  hockey:{title:'Hockey de aire',icon:'🏒',fun:true,how:'Mueve tu mazo con el dedo, golpea el disco y mételo en la portería de arriba.'},
  burbujas:{title:'Burbujas mágicas',icon:'🫧',how:'Toca burbujas hasta llegar justo al número de arriba. ¡Si te pasas, vuelves a empezar la cuenta!'},
  pociones:{title:'Pociones revueltas',icon:'🧪',how:'Toca un tubo y luego otro para verter. Cada tubo debe quedar de un solo color.'},
  excavacion:{title:'Excavación',icon:'⛏️',how:'Excava sin despertar a los escorpiones. El número dice cuántos hay alrededor de esa casilla.'},
  barco:{title:'Barco a la fuga',icon:'⛵',how:'Mueve el barco con los botones, las flechas o tocando el mar. Esquiva las rocas y recoge estrellas.'},
  tuberias:{title:'Circuito loco',icon:'⚡',how:'Toca las piezas para girarlas. La energía tiene que llegar a todas.'},
  melodia:{title:'Eco musical',icon:'🎵',how:'Mira y escucha la melodía. Después repítela. ¡Cada vez es más larga!'},
  caja:{title:'Caja fuerte',icon:'🔐',how:'Descubre el código. Verde: símbolo en su sitio. Amarillo: está, pero en otro sitio. Gris: no está.'},
  penaltis:{title:'Tanda de penaltis',icon:'⚽',how:'La flecha se mueve sola. Chuta cuando apunte a un hueco lejos del portero.'},
  sopa:{title:'Sopa de letras',icon:'🔎',how:'Encuentra las palabras. Toca la primera letra y luego la última.'},
  parejas:{title:'Parejas secretas',icon:'🃏',how:'Levanta dos cartas y encuentra las parejas. ¡Algunas están en inglés!'},
  cazaniebla:{title:'Cazaniebla',icon:'👾',how:'Toca solo los monstruos que cumplen la regla. ¡Deja tranquilos a los demás!'},
  duelo:{title:'Duelo contra el jefe',icon:'⚔️',how:'Acierta para atacar. Tres aciertos seguidos hacen un golpe doble. Si fallas o se acaba el tiempo, pierdes un corazón.'}
};

const c = (icon,name,fact) => ({icon,name,fact});
export const regions = [
  {id:'numeros',game:'burbujas',boss:{icon:'👾',name:'Don Restón'},
    intro:'¡La Niebla Gris ha apagado las islas! En la primera, Don Restón se está comiendo los números.',
    end:'Don Restón devuelve los números. ¡El gran anillo dorado vuelve a brillar!',
    creatures:[c('🐜','Hormiga','Puede cargar varias veces su propio peso.'),c('🐝','Abeja','Construye panales con celdas de seis lados.'),c('🕷️','Araña','Tiene ocho patas, así que no es un insecto.'),c('🐌','Caracol','Tiene miles de dientes diminutos en la lengua.'),c('🦎','Lagartija','Puede soltar la cola para escapar, y luego le crece otra.')]},
  {id:'laboratorio',game:'pociones',boss:{icon:'🧟',name:'Doctor Mocoverde'},
    intro:'El Doctor Mocoverde ha revuelto todas las pociones del laboratorio. ¡Qué pringue!',
    end:'Las pociones vuelven a su sitio y el invernadero se ilumina.',
    creatures:[c('🐸','Rana','Absorbe agua a través de la piel.'),c('🦋','Mariposa','Nota los sabores con las patas.'),c('🐛','Oruga','Se transforma por completo dentro de la crisálida.'),c('🐞','Mariquita','Come pulgones y ayuda a cuidar las plantas.'),c('🦠','Bacteria amable','Algunas bacterias convierten la leche en yogur.')]},
  {id:'tiempo',game:'excavacion',boss:{icon:'🗿',name:'Piedrón'},
    intro:'Piedrón ha escondido los tesoros bajo la arena y ha soltado escorpiones.',
    end:'¡Los tesoros están a salvo! La Esfinge te guiña un ojo.',
    creatures:[c('🦕','Dinosaurio cuellilargo','Algunos medían más que dos autobuses en fila.'),c('🐪','Dromedario','Guarda grasa en su joroba, no agua.'),c('🐈','Gato','En el antiguo Egipto era un animal muy querido.'),c('🦂','Escorpión','Brilla cuando lo iluminas con luz ultravioleta.'),c('🐍','Serpiente','Usa la lengua para captar olores.')]},
  {id:'planeta',game:'barco',boss:{icon:'🌪️',name:'Remolina'},
    intro:'La tormenta Remolina no deja pasar a ningún barco. ¡Sujeta el timón!',
    end:'El mar se calma y el faro vuelve a alumbrar.',
    creatures:[c('🐬','Delfín','Descansa con la mitad del cerebro despierta.'),c('🐋','Ballena azul','Es el animal más grande que se conoce.'),c('🦀','Cangrejo','Cambia de caparazón cuando crece.'),c('🐧','Pingüino','No puede volar, pero bajo el agua es veloz.'),c('🐻‍❄️','Oso polar','Bajo su pelo claro tiene la piel negra.')]},
  {id:'inventores',game:'tuberias',boss:{icon:'🤖',name:'Tornillón'},
    intro:'Tornillón ha desconectado todos los cables del observatorio.',
    end:'¡Chispas! Los engranajes giran y el telescopio despierta.',
    creatures:[c('🦫','Castor','Construye presas con ramas y barro.'),c('🦜','Loro','Algunos imitan palabras y sonidos.'),c('🦇','Murciélago','Muchos se orientan con el eco de sus chillidos.'),c('🦔','Erizo','Se hace una bola de púas para protegerse.'),c('🐿️','Ardilla','Entierra frutos y, si los olvida, puede nacer un árbol.')]},
  {id:'arte',game:'melodia',boss:{icon:'🎭',name:'Doble Cara'},
    intro:'Doble Cara ha robado la música y los colores del jardín.',
    end:'La fuente canta otra vez y las rosas recuperan su color.',
    creatures:[c('🦚','Pavo real','El macho abre su enorme cola para llamar la atención.'),c('🦩','Flamenco','Es rosa por lo que come.'),c('🦄','Unicornio','No existe, pero es el animal nacional de Escocia.'),c('🐦','Pajarillo cantor','Aprende a cantar escuchando a los adultos.'),c('🐠','Pez tropical','Sus colores le ayudan a reconocer a los suyos.')]},
  {id:'detectives',game:'caja',boss:{icon:'🥷',name:'Sombra Sigilosa'},
    intro:'Sombra Sigilosa ha cerrado la mansión con códigos secretos.',
    end:'¡Caso resuelto! Todas las ventanas de la mansión se encienden.',
    creatures:[c('🐕','Perro rastreador','Su olfato es muchísimo mejor que el nuestro.'),c('🐺','Lobo','Aúlla para comunicarse con su manada.'),c('🦝','Mapache','Reconoce las cosas con sus manos muy sensibles.'),c('🐈‍⬛','Gato negro','Ve muy bien con poca luz.'),c('🦨','Mofeta','Lanza un líquido apestoso para defenderse.')]},
  {id:'deporte',game:'penaltis',boss:{icon:'👹',name:'Trampotón'},
    intro:'Trampotón cambia las reglas del partido cuando va perdiendo. ¡Eso no vale!',
    end:'¡Goool! El estadio entero grita tu nombre.',
    creatures:[c('🐆','Leopardo','Es capaz de subir su comida a un árbol.'),c('🦘','Canguro','Usa la cola como si fuera otra pata.'),c('🐎','Caballo','Puede dormir de pie.'),c('🐇','Conejo','Sus dientes no dejan de crecer.'),c('🦅','Águila','Distingue una presa desde muy lejos.')]},
  {id:'biblioteca',game:'sopa',boss:{icon:'🧛',name:'Conde Borraletras'},
    intro:'El Conde Borraletras está dejando los libros en blanco.',
    end:'Las palabras vuelven volando a sus páginas.',
    creatures:[c('🐘','Elefante','Su trompa no tiene ni un solo hueso.'),c('🦥','Perezoso','Baja del árbol más o menos una vez por semana para hacer caca.'),c('🦒','Jirafa','Tiene siete vértebras en el cuello, igual que tú.'),c('🦓','Cebra','No hay dos cebras con las mismas rayas.'),c('🐼','Panda','Pasa buena parte del día comiendo bambú.')]},
  {id:'niebla',title:'El Corazón de la Niebla',color:'#b9b4e8',game:null,boss:{icon:'🌫️',name:'La Niebla Gris'},
    intro:'Las nueve luces están encendidas. Solo queda llegar al corazón de la Niebla Gris.',
    end:'¡Lo has conseguido! La Niebla se deshace y las islas son libres. ¡Eres leyenda!',
    creatures:[c('🦁','León','Su rugido se oye a varios kilómetros.'),c('🐯','Tigre','También tiene rayas en la piel, bajo el pelo.'),c('🦭','Foca','Puede aguantar mucho tiempo sin respirar bajo el agua.'),c('👻','Nieblín','Era un trocito de niebla. Ahora es tu amigo.'),c('🐉','Dragón de Luz','Solo aparece ante quien salva las diez regiones.')]}
];

export const shop = [
  ['🌼','Margaritas',20],['🌵','Cactus',25],['🍄','Seta gigante',30],['🪨','Roca trepadora',30],['🌳','Árbol',40],['🌴','Palmera',45],
  ['🪵','Tronco banco',45],['🔥','Hoguera',55],['⛺','Tienda de campaña',70],['🪁','Cometa',70],['⚽','Balón',75],['🛝','Tobogán',80],
  ['🎈','Globo',140],['🪴','Planta rara',140],['🏹','Tiro con arco',150],['🪑','Silla de capitán',150],['🧸','Oso de peluche',160],['🎪','Carpa de circo',170],
  ['🛶','Canoa',180],['🎸','Guitarra',190],['🛹','Monopatín',190],['🥁','Tambor',200],['🔭','Telescopio',200],['🗽','Estatua',210],
  ['⛲','Fuente',220],['🎡','Noria',240],['🚁','Helicóptero',260],['🌋','Volcán',270],['🏰','Castillo',290],['🎢','Montaña rusa',310],
  ['🛸','Platillo volante',320],['🚂','Tren de vapor',340],['🌈','Arcoíris',360],['🏴‍☠️','Bandera pirata',370],['💎','Diamante',410],['👑','Corona de leyenda',510]
].map(([icon,name,price])=>({icon,name,price}));
export const themes = [['Pradera',0],['Playa',200],['Nieve',300],['Espacio',500]].map(([name,price])=>({name,price}));

export const wordSets = [
  ['Mar',['BARCO','PULPO','PLAYA','ARENA','CONCHA','ANCLA','BALLENA','FARO','OLAS','CORAL']],
  ['Bosque',['SETA','LOBO','CIERVO','HOJA','PINO','RAMA','NIDO','BELLOTA','ZORRO','SENDERO']],
  ['Cocina',['PAN','QUESO','SOPA','PLATO','TOMATE','HUEVO','ARROZ','HORNO','CUCHARA','GALLETA']],
  ['Espacio',['LUNA','COMETA','COHETE','MARTE','TIERRA','VENUS','NAVE','ESTRELLA','NOCHE','SATURNO']],
  ['Cuerpo',['MANO','CODO','RODILLA','HUESO','DEDO','PIEL','DIENTE','CEJA','HOMBRO','CEREBRO']],
  ['Castillo',['TORRE','REINA','PUENTE','ESPADA','ESCUDO','CORONA','FOSO','TESORO','LLAVE']],
  ['Deporte',['META','EQUIPO','SALTO','CARRERA','PORTERO','RED','TENIS','GOL','PISTA']],
  ['Escuela',['LIBRO','PIZARRA','GOMA','MESA','PATIO','RECREO','CUENTO','LETRA','AMIGO','REGLA']],
  ['Animales',['GATO','PERRO','VACA','TIGRE','CABRA','OVEJA','PATO','ERIZO','CABALLO','GALLINA']],
  ['Tiempo',['LLUVIA','NIEVE','VIENTO','NUBE','RAYO','TRUENO','SOL','HIELO','NIEBLA','VERANO']]
];

export const english = [['🐶','dog'],['🐱','cat'],['🐟','fish'],['🍎','apple'],['🏠','house'],['🌞','sun'],['🌙','moon'],['⭐','star'],['🚗','car'],['📖','book'],['🌳','tree'],['🥛','milk'],['🍞','bread'],['🐴','horse'],['🐦','bird'],['🔑','key'],['🎩','hat'],['👟','shoe'],['🌧️','rain'],['❄️','snow'],['🔥','fire'],['🚪','door'],['🥚','egg'],['🧀','cheese']];

// Pregunta | correcta | errónea | errónea
const bank = text => text.trim().split('\n').map(line=>{const [prompt,...options]=line.trim().split('|');return {prompt,options};});
export const questions = {
  numeros:bank(`
¿Cuántos lados tiene un hexágono?|6|5|8
¿Cuántos minutos hay en una hora y media?|90|60|150
¿Qué número es par?|28|37|51
¿Cuánto es la mitad de 50?|25|20|30
¿Cuántos gramos hay en un kilo?|1000|100|10
¿Qué número sigue? 3, 6, 12, 24...|48|36|30
¿Cuántas caras tiene un cubo?|6|4|8
¿Cuál es el triple de 12?|36|24|15`),
  laboratorio:bank(`
¿Qué gas necesitamos respirar para vivir?|Oxígeno|Helio|Vapor
¿En qué se convierte el agua cuando hierve?|Vapor|Hielo|Aceite
¿Qué parte de la planta absorbe agua del suelo?|Las raíces|Las flores|Los frutos
¿Qué atrae un imán?|Un clavo de hierro|Un lápiz de madera|Un vaso de cristal
¿Cuál de estos animales es un mamífero?|Murciélago|Pingüino|Tiburón
¿Cómo se llama el animal que solo come plantas?|Herbívoro|Carnívoro|Omnívoro
¿Qué órgano bombea la sangre?|El corazón|El pulmón|El estómago
¿A cuántos grados se congela normalmente el agua pura?|0 °C|50 °C|100 °C
¿Qué necesita una planta para fabricar su alimento?|Luz|Oscuridad total|Arena seca
¿Cuál es un sólido?|Una piedra|El zumo|El aire
¿Qué usarías para ver una célula?|Microscopio|Telescopio|Termómetro
¿Qué insecto hace miel?|La abeja|La hormiga|El grillo`),
  tiempo:bank(`
¿Para qué se construyeron las pirámides de Guiza?|Como tumbas de faraones|Como estadios|Como mercados
¿Quiénes construyeron el acueducto de Segovia?|Los romanos|Los vikingos|Los egipcios
¿Cuántos años tiene un siglo?|100|10|1000
¿Qué pintaban en la cueva de Altamira?|Animales|Coches|Barcos de vapor
¿Qué lengua hablaban los antiguos romanos?|Latín|Inglés|Chino
¿Cómo se llama quien excava para estudiar el pasado?|Arqueólogo|Astrónomo|Botánico
¿Qué invento llegó antes?|La rueda|La bombilla|El teléfono
¿Quién gobernaba en el antiguo Egipto?|El faraón|El presidente|El samurái
¿Dónde vivía un señor feudal en la Edad Media?|En un castillo|En un rascacielos|En una estación
¿En qué año llegó Colón a América?|1492|1992|1776
¿Qué escritura usaban los antiguos egipcios?|Jeroglíficos|Emojis|Braille
¿Qué es un fósil?|Un resto o huella de un ser vivo antiguo|Una moneda nueva|Un tipo de nube`),
  planeta:bank(`
¿Cuál es el océano más grande?|Pacífico|Atlántico|Ártico
¿Cuál es la capital de Francia?|París|Roma|Lisboa
¿Por dónde sale el Sol?|Por el este|Por el oeste|Por el norte
¿En qué continente está Egipto?|África|Europa|Oceanía
¿Qué país está pegado a España?|Portugal|Grecia|Suecia
¿Dónde viven los pingüinos emperador?|En la Antártida|En el Sahara|En el Amazonas
¿Cómo se llama una tierra rodeada de agua por todas partes?|Isla|Valle|Meseta
¿Qué línea imaginaria divide la Tierra en norte y sur?|El ecuador|El horizonte|La costa
¿Cuál es la capital de Italia?|Roma|Berlín|Atenas
¿Qué río cruza el desierto de Egipto?|El Nilo|El Ebro|El Amazonas
¿Qué instrumento señala el norte?|La brújula|El reloj|La regla
¿Cuál es la montaña más alta sobre el nivel del mar?|Everest|Teide|Mulhacén`),
  inventores:bank(`
¿Qué es un algoritmo?|Una lista ordenada de pasos|Un animal marino|Un tipo de metal
¿Qué hace un bucle en un programa?|Repite instrucciones|Apaga la luz|Borra la pantalla
¿Qué energía usa un panel solar?|La luz del Sol|El viento|El carbón
¿Qué pieza ayuda a levantar peso con una cuerda?|La polea|La brújula|El imán
¿Qué material deja pasar bien la electricidad?|El cobre|La madera seca|El plástico
¿Qué mueve un molino de viento?|El aire|La arena|La luz
¿Qué significa depurar un programa?|Buscar y arreglar errores|Pintarlo|Hacerlo más lento
¿Qué guarda energía en una linterna?|La pila|El cristal|El botón
¿Qué hace un sensor?|Detecta cosas|Cocina|Escribe cuentos
¿Qué máquina simple es un tobogán?|Un plano inclinado|Una rueda|Una polea
Si un robot gira dos veces a la derecha, ¿cómo queda?|Mirando hacia atrás|Mirando igual|Tumbado
¿Qué construirías para cruzar un río?|Un puente|Un pozo|Una chimenea`),
  arte:bank(`
¿Qué color sale al mezclar pintura azul y amarilla?|Verde|Naranja|Morado
¿Cuántas cuerdas tiene una guitarra española normal?|6|3|12
¿Quién pintó el Guernica?|Picasso|Velázquez|Leonardo da Vinci
¿Qué color sale al mezclar pintura roja y amarilla?|Naranja|Verde|Gris
¿Qué instrumento se toca soplando?|La flauta|El violín|El tambor
¿Cómo se llama un dibujo de tu propia cara?|Autorretrato|Paisaje|Bodegón
¿Quién dirige una orquesta?|El director o la directora|El pintor|El portero
¿Qué instrumento es de percusión?|El tambor|La trompeta|El violonchelo
¿Qué usa un escultor?|Piedra o barro|Un micrófono|Una red
¿Quién pintó Las meninas?|Velázquez|Picasso|Miró
¿Cuál es un color cálido?|Rojo|Azul|Violeta azulado
¿Cuántas líneas tiene un pentagrama?|5|3|7`),
  detectives:bank(`
Ana es más alta que Leo. Leo es más alto que Sol. ¿Quién es más bajo?|Sol|Leo|Ana
Hay tres cajas. El tesoro no está ni en la roja ni en la azul. ¿Dónde está?|En la otra caja|En la roja|En la azul
¿Qué prueba demuestra mejor que alguien pasó por el barro?|Su huella|Un rumor|Una canción
El ladrón es zurdo. ¿A quién investigas primero?|A quien escribe con la izquierda|A quien escribe con la derecha|A quien no sabe nadar
Ayer fue martes. ¿Qué día será mañana?|Jueves|Miércoles|Viernes
Todos los gatos de Mar son negros. Pipo es gato de Mar. ¿De qué color es?|Negro|Blanco|No se sabe
¿Qué palabra sobra? Lupa, huella, pista, tortilla|Tortilla|Huella|Lupa
Un testigo dice que lo vio todo con los ojos cerrados. ¿Qué piensas?|No pudo verlo|Es la mejor prueba|Veía de noche
Si A = 1, B = 2 y C = 3, ¿qué palabra es 3-1-2-1?|CABA|BACA|ABCA
La luz estaba apagada, pero la bombilla quema. ¿Qué ha pasado?|Se apagó hace poco|Nunca se encendió|Está rota desde ayer
¿Cómo se llama lo que demuestra que estabas en otro sitio?|Coartada|Motivo|Huella
Entran 5 personas y salen 3. ¿Cuántas quedan si al principio no había nadie?|2|8|3`),
  deporte:bank(`
¿Cuántos jugadores de cada equipo hay en la pista en fútbol sala?|5|7|11
¿Cuántos jugadores empiezan por equipo en un partido de fútbol 11?|11|9|5
¿Qué conviene hacer antes de correr mucho?|Calentar|Comer mucho|Dormirse
¿Qué bebida es la mejor al hacer deporte normal?|Agua|Refresco|Café
¿Cuántos anillos tiene el símbolo olímpico?|5|4|6
¿En qué deporte se usa una raqueta?|Tenis|Natación|Judo
¿Cuánto vale una canasta desde detrás de la línea de triple?|3|2|1
¿Qué haces si un rival se cae?|Ayudarle|Reírte|Quitarle la zapatilla
¿Dónde nacieron los antiguos Juegos Olímpicos?|En Grecia|En Japón|En Canadá
¿Cuántos tiempos tiene un partido normal de fútbol?|2|3|4
¿Qué estilo de natación se hace boca arriba?|Espalda|Braza|Mariposa
Si tu equipo gana 4-1, ¿por cuántos goles gana?|3|4|5`),
  biblioteca:bank(`
¿Qué palabra está bien escrita?|Huevo|Uevo|Huebo
¿Cuál es lo contrario de valiente?|Cobarde|Fuerte|Alegre
¿Qué palabra es un verbo?|Saltar|Mesa|Rojo
¿Cuál es un sinónimo de contento?|Alegre|Triste|Cansado
¿Quién escribió Don Quijote de la Mancha?|Cervantes|Lorca|Gloria Fuertes
¿Qué palabra rima con ratón?|Camión|Gata|Queso
¿Cuál es el plural de pez?|Peces|Pezes|Pezs
¿Cómo se llama el oso de «El libro de la selva»?|Baloo|Winnie|Yogui
¿Qué palabra lleva tilde?|Árbol|Casa|Perro
¿Cuántas sílabas tiene mariposa?|4|3|5
¿Qué signo cierra una pregunta?|?|!|.
Blanco por fuera, amarillo por dentro, lo pone una gallina. ¿Qué es?|El huevo|El plátano|La nuez`)
};
