---
author: Carlos J. Gil Bellosta
categories:
- varios
date: 2026-12-03
description: "Un análisis de cómo ha evolucionado el tratamiento de la pornografía en El País desde su fundación en 1976 hasta el presente."
tags:
- elpaís
- pornografía
- historia
title: "El País y la pornografía (1976–2026)"
url: /2026/12/03/pornografia-el-pais/
---

Hace un tiempo y por motivos que no vale la pena reiterar aquí, me zambullí en un corpus muy peculiar: el de [todos los artículos aparecidos en El País desde su fundación que llevan la etiqueta «pornografía»](https://elpais.com/noticias/pornografia/). Son 1591 en total.

Hoy me ha dado por volver a ese corpus para analizar la evolución de la «valencia» de dichos artículos durante los últimos cincuenta años. Así que le he pedido a mi agente[^4] que registre, para cada uno de los artículos:

- El título.
- La URL.
- La fecha de publicación.
- La valencia.
- Y, en una segunda pasada y por los motivos que explicaré debajo, el tipo de pieza: carta al director, artículo de opinión, otros.

La valencia de un artículo es una nota entre 0 y 10 que mi agente le asigna tras leer su texto completo de acuerdo con las siguientes reglas:

- **0** correspondería a artículos que pudieran haber estado firmados por un censor del primer franquismo, un ayatolá o una de esas encarnaciones modernas de los anteriores que no tengo claro a qué nombre responden hoy en día. Son artículos en los que se muestra la pornografía como algo que debería prohibirse, que corrompe a quien la consume y que daña a quienes la producen.
- **10**, a artículos que bien podrían haber sido dictados por el departamento de relaciones públicas de un estudio pornográfico.

El resultado bruto es este:

![Pornografía en El País](/img/2026/porn_elpais_valence_timeseries.png#center)

Que la valencia expresa lo que se espera de ella es algo que he validado a través del análisis manual de una muestra de entradas. Así he aprendido cosas como que en mayo del 78 el periódico publicó una [carta a su director que tituló «Defensa de la pornografía»](https://elpais.com/diario/1978/05/07/opinion/263340002_850215.html) y que firmaba un tal Federico Jiménez Losantos, vecino de Barcelona. O como que:

> Tres presuntos comandos de ETA político-militar interrumpieron anoche [la del 26 de enero de 1980] en Bilbao, simultáneamente, las proyecciones de tres películas clasificadas «S», en los cines Abando, Multi-1 y Multi-7, donde se proyectaban, respectivamente, las películas [_Morir de deseo_](https://www.imdb.com/es-es/title/tt0315099/), [_Miedo al escándalo de una mujer casada_](https://www.imdb.com/es-es/title/tt0076668/) y [_Violación en el último tren de la noche_](https://www.imdb.com/es-es/title/tt0073836/). En los tres casos, los comandos, formados por dos personas cada uno, entraron en la sala tras pagar su entrada. Cuando ya estaba avanzada la proyección salieron al pasillo e hicieron varios disparos al aire. Después manifestaron en voz alta que películas de ese tipo son las que dan lugar a las violaciones, antes de marcharse rápidamente.

Abundando en la noticia anterior, el resumen que de la última de las tres películas boicoteadas por el celo puritano de los «polimilis» hace IMDB es así de sugerente:

> Un par de delincuentes psicóticos y una ninfómana demente aterrorizan a dos jóvenes durante un viaje en tren de Alemania a Italia.

Como la gráfica de la media no proporciona demasiada información ---como cabe esperar de un resumen de esas características---, he creado otra que muestra la distribución de los artículos por quintiles:

![Pornografía en El País](/img/2026/porn_elpais_valence_stacked.png#center)

La distribución causa cierta perplejidad: el rechazo a la pornografía en un medio hermano del primer Canal+ ---famoso por su programación de la madrugada del viernes---, parece tener forma de U cuando la priori era una tendencia creciente. El conflicto entre lo esperado y lo observado se resuelve parcialmente al segmentar los textos publicados en El País por tipo:

![Pornografía en El País](/img/2026/porn_elpais_valence_stacked_by_type.png#center)

En los primeros años de andadura del periódico abundan las cartas de lectores protestando por la avalancha de culos y tetas[^1]; la línea editorial, sin embargo, es mucho más liberal. Con el tiempo, esta vira hacia el conservadurismo y los lectores dejan de escribir ---al menos, sobre este asunto---.

Queda por explicar la alta frecuencia de artículos con valencia negativa en los ochenta. He explorado una muestra de tales noticias y he encontrado, sobre todo, notas informativas sobre sucesos como:

- Que el [alcalde y arzobispo de Manila critican a Imelda Marcos](https://elpais.com/diario/1985/02/01/cultura/476060410_850215.html)[^2] por patrocinar un festival de cine de arte y ensayo en el que, se ve, se proyectaron «películas pornográficas». El artículo no tiene desperdicio:

> En 1982, el Festival Internacional de Cine de Manila fue financiado por el ECP, gracias a las ganancias procedentes de la proyección de películas pornográficas, después de que diversos ministros rechazaran darle ayuda financiera.

- Que [los obispos italianos iban a pedir en 1987 una ley contra la pornografía](https://elpais.com/diario/1987/11/16/sociedad/564015605_850215.html) que algo tenía también que ver con la inefabilísima y por aquel entonces diputada [Cicciolina](https://es.wikipedia.org/wiki/Ilona_Staller).
- Que Linda Lovelace, la protagonista de «Garganta Profunda», la segunda película más increíble del género[^3], tras abandonar la industria, abrazar la fe en Jesucristo y el credo feminista, [iba a proferir «radicales pareados feministas contra los estragos de la pornografía» en una manifestación en Indianapolis](https://elpais.com/diario/1984/08/14/ultima/461282406_850215.html) «para erradicar la obsesión sexual de América» allá por 1984.

Y otras del mismo tenor a las que mi agente ha decidido asignar una valencia baja en tanto que el medio da voz a terceros que critican la pornografía, aunque no emita un juicio de valor propio.

El agente también advierte que el gris de la gráfica anterior corresponde a crónicas de sucesos «más que a neutralidad deliberada» y también que la franja «celebratoria» de los 2010 es «un fenómeno puro» de la época, «siempre mediada por el feminismo, el arte o la pedagogía».

O algo así.

[^1]: Hay una divertidísima de una señora de Pamplona con apelaciones al «Derecho Natural» (así, en mayúsculas): «Primeramente afirmo que es inadmisible su tolerancia en todo Estado de Derecho que se precie de serio, ya que es contraria al Derecho Natural. Si se niega el Derecho Natural, ¿en base a qué norma objetiva se puede perseguir el robo, la violación o el asesinato?»
[^2]: Esposa del dictador de entonces, que hay que decirlo todo.
[^3]: La primera es sin duda «Las chicas bazuka», una película posiblemente mítica y posiblemente desaparecida, de la que únicamente se sabe que parodia y deconstruye absolutamente el género.
[^4]: Hermes, se llama. Hace de arnés en estos días para Muse Spark 1.3, que es casi gratis si le regalas tus datos.