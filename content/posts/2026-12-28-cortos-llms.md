---
author: Carlos J. Gil Bellosta
categories:
- cortos
date: 2026-12-28
description: "Como los rendimientos decrecientes de la investigación en LLMs, la resitencia ludita entre los desarrolladores de Go y el papel de los diseñadores en la era de la IA."
tags:
- llms
- ia
- economía
- videojuegos
- soberanía tecnológica
title: 'Notas (49): LLMs y GTA, LLMs y burbujas, LLMs y más cosas'
url: /2026/12/28/cortos-llms/
---

Para un observador externo, parece una explosión de inteligencia. Pero Luis Garicano y Alex Imas han analizado los dat  os ---en particular, los de METR y los del gasto en I+D de Anthropic--- y han hallado indicios de que las ideas son cada vez más difíciles de encontrar y que [lo que sostiene la aceleración observada desde octubre de 2025 es una inversión que crece aún más rápido](https://www.siliconcontinent.com/p/are-we-approaching-an-intelligence).

¿Y si «se cae» la IA? ¿Cuáles serían las implicaciones económicas? Dos artículos recientes ([este](https://www.grumpy-economist.com/p/ai-macroeconomics) y [este](https://www.piie.com/publications/working-papers/2026/what-if-ai-boom-bubble-and-it-bursts)) ofrecen una visión tranquilizadora: no tendría el impacto devastador del pinchazo de otras burbujas que aún recordamos y, en particular, sería difícil que desencadenase una crisis financiera sistémica. Hay que tener en cuenta, además, que la perspectiva de esos artículos es estadounidense. En Europa, previsiblemente, nos afectaría menos: ni invertimos en IA ni participamos significativamente en las cadenas de suministro.

Relacionado con lo anterior, [un tercio de la cadena de suministro de la IA es «invisible» para los gobiernos](https://www.cam.ac.uk/stories/ai-supply-chain-invisible). Países de los que no se habla demasiado, como Japón, Alemania, Bélgica o Corea del Sur, tienen más influencia de la que se les supone habitualmente y la industria está más dispersa de lo que parece. Por ello, la «soberanía total» es una quimera.

Si la IA fuese a tener el gran impacto en la economía del que tanto se habla, debería ser capaz de ejecutar eficazmente una parte sustancial de las tareas que componen la actividad económica. [Arnold Kling ha compilado una lista de ellas que, sospecha, están todavía muy lejos de su alcance](https://arnoldkling.substack.com/p/25-things-ai-wont-do-in-2027).

Los desarrolladores de Go[^1] están [en contra de las contribuciones de código de los LLMs](https://go.dev/blog/llm-era). Los motivos son razonables, pero mi pronóstico es que su enfoque envejecerá mal.

Alexander Kustov ha publicado una [herramienta abierta para auditar trabajos en ciencias sociales](https://github.com/alexkustov/does-it-hold-up/). Está pensado para que los autores auditen su propio trabajo. Eso sí, no sé si será útil para analizar esos panfletos discursivos y apriorísticos que en España todavía se hacen pasar por científicos.

Hang Xu identifica un patrón: los sistemas de diseño tradicionales construyen productos a partir de un prototipo simple; sin embargo, las primeras iteraciones de la IA generan modelos complejos y llenos de funcionalidades, de modo que [la tarea del diseñador humano se reduce a simplificarlos](https://simonwillison.net/2026/Dec/18/hang-xu/).

![IA prototyping](/img/2026/design-ia.jpg#center)

Finalmente, enlazo dos artículos que analizan cómo la IA está subvirtiendo la industria de los videojuegos y que, a pesar de sus diferencias, vienen a decir lo mismo. El primero presta atención al [reciente lanzamiento del GTA 6](https://news.manifold.markets/p/generate-your-own-gta-6), mientras que el segundo tiene [alcance más general](https://www.highcaffeinecontent.com/blog/20261224-End-Of-An-Era). Ambos subrayan la facilidad con la que la IA permite portar juegos entre distintas plataformas e incluso modificarlos. Todo apunta a que los usuarios podrán desarrollar sus propios juegos a medida en el medio plazo. Además, el segundo artículo discute algo que trasciende el ámbito de los videojuegos: cómo la IA puede volver irrelevantes los _frameworks_ intermedios con los que actualmente se modulariza el desarrollo del _software_.

[^1]: Es decir, los que desarrollan el lenguaje Go, no los que desarrollan otras aplicaciones con él.