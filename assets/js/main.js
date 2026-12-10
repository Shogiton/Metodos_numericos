/* =========================================
   CONFIGURACIÓN GENERAL
========================================= */

const EPSILON = 1e-12;
let ultimoCampoFuncion = null;

window.addEventListener("DOMContentLoaded", () => {
    inicializarPuntosInterpolacion();
    configurarTecladoCientifico();
    configurarCamposFuncion();
    toggleTipoIntegral();
});

function mostrarMensaje(id, mensaje, tipo = "error") {
    const elemento = document.getElementById(id);
    const clase = tipo === "success"
        ? "result-success"
        : tipo === "warning"
            ? "result-warning"
            : "result-error";

    elemento.innerHTML = `<div class="result-message ${clase}">${mensaje}</div>`;
}

function esFinito(valor) {
    return typeof valor === "number" && Number.isFinite(valor);
}

function validarNumero(valor, nombre) {
    const numero = Number(valor);

    if (!Number.isFinite(numero)) {
        throw new Error(`${nombre} debe ser un número válido.`);
    }

    return numero;
}

function formatear(numero, decimales = 8) {
    if (!Number.isFinite(numero)) return "No definido";

    if (Math.abs(numero) > 1e7 || (Math.abs(numero) < 1e-5 && numero !== 0)) {
        return numero.toExponential(5);
    }

    return numero.toFixed(decimales);
}

/* =========================================
   FUNCIONES MATEMÁTICAS Y ÁNGULOS
========================================= */

function obtenerModoAngular() {
    return document.getElementById("angle-mode")?.value || "rad";
}

function crearFuncion(expresion) {
    if (!expresion || !expresion.trim()) {
        throw new Error("Debes introducir una función.");
    }

    let compilada;

    try {
        compilada = math.compile(expresion);
    } catch (error) {
        throw new Error("La expresión matemática no es válida: " + error.message);
    }

    const grados = obtenerModoAngular() === "deg";
    const factor = Math.PI / 180;

    const scopeFunciones = {
        sin: x => Math.sin(grados ? x * factor : x),
        cos: x => Math.cos(grados ? x * factor : x),
        tan: x => Math.tan(grados ? x * factor : x),

        asin: x => {
            const r = Math.asin(x);
            return grados ? r / factor : r;
        },

        acos: x => {
            const r = Math.acos(x);
            return grados ? r / factor : r;
        },

        atan: x => {
            const r = Math.atan(x);
            return grados ? r / factor : r;
        },

        nthRoot: (x, n) => {
            if (n === 0) throw new Error("El índice de la raíz no puede ser cero.");
            return math.nthRoot(x, n);
        }
    };

    return (variables = {}) => {
        const resultado = compilada.evaluate({
            ...scopeFunciones,
            ...variables
        });

        const numero = typeof resultado === "number"
            ? resultado
            : Number(resultado);

        if (!Number.isFinite(numero)) {
            throw new Error("La función produjo un resultado no válido.");
        }

        return numero;
    };
}

/* =========================================
   TECLADO CIENTÍFICO
========================================= */

function configurarCamposFuncion() {
    const campos = [
        document.getElementById("eq-func"),
        document.getElementById("int-func"),
        document.getElementById("int2d-func")
    ];

    campos.forEach(campo => {
        if (!campo) return;

        campo.addEventListener("focus", () => {
            ultimoCampoFuncion = campo;
        });

        campo.addEventListener("click", () => {
            ultimoCampoFuncion = campo;
        });
    });

    ultimoCampoFuncion = campos[0];
}

function configurarTecladoCientifico() {
    document.querySelectorAll("[data-insert]").forEach(boton => {
        boton.addEventListener("click", () => {
            insertarEnFuncion(boton.dataset.insert);
        });
    });

    document.querySelectorAll("[data-action]").forEach(boton => {
        boton.addEventListener("click", () => {
            const campo = obtenerCampoActivo();
            if (!campo) return;

            if (boton.dataset.action === "clear") {
                campo.value = "";
            }

            if (boton.dataset.action === "backspace") {
                const inicio = campo.selectionStart;
                const fin = campo.selectionEnd;

                if (inicio === fin && inicio > 0) {
                    campo.value =
                        campo.value.substring(0, inicio - 1) +
                        campo.value.substring(fin);

                    campo.setSelectionRange(inicio - 1, inicio - 1);
                } else {
                    campo.value =
                        campo.value.substring(0, inicio) +
                        campo.value.substring(fin);

                    campo.setSelectionRange(inicio, inicio);
                }
            }

            campo.focus();
        });
    });
}

function obtenerCampoActivo() {
    const activo = document.activeElement;

    if (
        activo &&
        ["eq-func", "int-func", "int2d-func"].includes(activo.id)
    ) {
        return activo;
    }

    return ultimoCampoFuncion || document.getElementById("eq-func");
}

function insertarEnFuncion(texto) {
    const campo = obtenerCampoActivo();
    if (!campo) return;

    const inicio = campo.selectionStart ?? campo.value.length;
    const fin = campo.selectionEnd ?? campo.value.length;

    campo.value =
        campo.value.substring(0, inicio) +
        texto +
        campo.value.substring(fin);

    const nuevaPosicion = inicio + texto.length;

    campo.focus();
    campo.setSelectionRange(nuevaPosicion, nuevaPosicion);

    ultimoCampoFuncion = campo;
}

/* =========================================
   PESTAÑAS
========================================= */

function switchTab(tabName) {
    document.querySelectorAll(".tab-content").forEach(seccion => {
        seccion.classList.add("hidden");
    });

    document.querySelectorAll(".tab-btn").forEach(boton => {
        boton.classList.remove(
            "active-equations",
            "active-interpolation",
            "active-integration"
        );
    });

    const seccion = document.getElementById("tab-" + tabName);
    const boton = document.getElementById("btn-" + tabName);

    if (!seccion || !boton) return;

    seccion.classList.remove("hidden");

    if (tabName === "ecuaciones") {
        boton.classList.add("active-equations");
    } else if (tabName === "interpolacion") {
        boton.classList.add("active-interpolation");
    } else if (tabName === "integracion") {
        boton.classList.add("active-integration");
    }

    setTimeout(() => {
        if (window.Plotly) {
            document.querySelectorAll(".js-plotly-plot").forEach(grafico => {
                Plotly.Plots.resize(grafico);
            });
        }
    }, 100);
}

/* =========================================
   MÓDULO DE INTERPOLACIÓN: PUNTOS
========================================= */

function inicializarPuntosInterpolacion() {
    const contenedor = document.getElementById("puntos-container");
    contenedor.innerHTML = "";

    const puntos = [
        { x: 0, y: 1 },
        { x: 1, y: 3 },
        { x: 2, y: 6 },
        { x: 3, y: 12 }
    ];

    puntos.forEach(punto => agregarFilaPunto(punto.x, punto.y));
}

function agregarFilaPunto(x = 0, y = 0) {
    const contenedor = document.getElementById("puntos-container");
    const fila = document.createElement("div");

    fila.className = "point-row";

    const inputX = document.createElement("input");
    inputX.type = "number";
    inputX.step = "any";
    inputX.value = x;
    inputX.placeholder = "x";

    const inputY = document.createElement("input");
    inputY.type = "number";
    inputY.step = "any";
    inputY.value = y;
    inputY.placeholder = "y";

    const botonEliminar = document.createElement("button");
    botonEliminar.type = "button";
    botonEliminar.className = "point-remove";
    botonEliminar.textContent = "×";
    botonEliminar.title = "Eliminar punto";

    botonEliminar.addEventListener("click", () => fila.remove());

    fila.append(inputX, inputY, botonEliminar);
    contenedor.appendChild(fila);
}

function agregarPuntoTabla() {
    agregarFilaPunto();
}

function generarPuntosDesdeFuncion() {
    try {
        const expresion = document.getElementById("eq-func").value;
        const f = crearFuncion(expresion);

        const contenedor = document.getElementById("puntos-container");
        contenedor.innerHTML = "";

        for (let i = 0; i <= 4; i++) {
            const y = f({ x: i });
            agregarFilaPunto(i, Number(y.toFixed(6)));
        }

        mostrarMensaje(
            "interp-results",
            "Se generaron cinco puntos a partir de la función de ecuaciones.",
            "success"
        );
    } catch (error) {
        mostrarMensaje("interp-results", error.message);
    }
}

/* =========================================
   MÓDULO 1: ECUACIONES
========================================= */

function buscarIntervalo(f, a, b) {
    let fa = f({ x: a });
    let fb = f({ x: b });

    if (fa === 0) return { a, b: a };
    if (fb === 0) return { a: b, b };

    if (fa * fb < 0) return { a, b };

    let centro = (a + b) / 2;
    let paso = Math.max(Math.abs(b - a), 0.1);

    for (let i = 0; i < 35; i++) {
        const izquierda = centro - paso;
        const derecha = centro + paso;

        const fIzq = f({ x: izquierda });
        const fDer = f({ x: derecha });

        if (fIzq === 0) {
            return { a: izquierda, b: izquierda };
        }

        if (fDer === 0) {
            return { a: derecha, b: derecha };
        }

        if (fIzq * fDer < 0) {
            return { a: izquierda, b: derecha };
        }

        paso *= 2;

        if (!Number.isFinite(paso) || paso > 1e8) break;
    }

    return null;
}

function derivadaNumerica(f, x) {
    const h = 1e-5 * Math.max(1, Math.abs(x));

    return (
        f({ x: x + h }) - f({ x: x - h })
    ) / (2 * h);
}

function segundaDerivadaNumerica(f, x) {
    const h = 1e-4 * Math.max(1, Math.abs(x));

    return (
        f({ x: x + h }) -
        2 * f({ x }) +
        f({ x: x - h })
    ) / (h * h);
}

function resolverEcuacion() {
    const contenedor = document.getElementById("eq-results");

    try {
        const expresion = document.getElementById("eq-func").value;
        const metodo = document.getElementById("eq-method").value;

        let x0 = validarNumero(
            document.getElementById("eq-x0").value,
            "El extremo inferior"
        );

        let x1 = validarNumero(
            document.getElementById("eq-x1").value,
            "El extremo superior"
        );

        const tolerancia = validarNumero(
            document.getElementById("eq-tol").value,
            "La tolerancia"
        );

        const maxIter = Number(
            document.getElementById("eq-maxiter").value
        );

        if (tolerancia <= 0) {
            throw new Error("La tolerancia debe ser mayor que cero.");
        }

        if (!Number.isInteger(maxIter) || maxIter < 1 || maxIter > 500) {
            throw new Error("El máximo de iteraciones debe estar entre 1 y 500.");
        }

        const f = crearFuncion(expresion);
        const autoIntervalo = document.getElementById("eq-auto-bracket").checked;

        let iteraciones = [];
        let raiz = null;
        let convergio = false;
        let mensaje = "";

        /* ---------- BISECCIÓN ---------- */

        if (metodo === "biseccion") {
            let a = x0;
            let b = x1;

            let fa = f({ x: a });
            let fb = f({ x: b });

            if (fa === 0) {
                raiz = a;
                convergio = true;
            } else if (fb === 0) {
                raiz = b;
                convergio = true;
            } else {
                if (fa * fb > 0 && autoIntervalo) {
                    const intervalo = buscarIntervalo(f, a, b);

                    if (intervalo) {
                        a = intervalo.a;
                        b = intervalo.b;
                        fa = f({ x: a });
                        fb = f({ x: b });

                        mensaje = "Se encontró automáticamente un intervalo adecuado.";
                    }
                }

                if (fa * fb > 0) {
                    throw new Error(
                        "Bisección necesita un intervalo con cambio de signo. " +
                        "No se encontró una raíz encerrada en el intervalo indicado."
                    );
                }

                for (let i = 1; i <= maxIter; i++) {
                    const c = (a + b) / 2;
                    const fc = f({ x: c });
                    const error = Math.abs(b - a) / 2;

                    iteraciones.push({
                        i, a, b, x: c, fx: fc, error
                    });

                    raiz = c;

                    if (Math.abs(fc) <= tolerancia || error <= tolerancia) {
                        convergio = true;
                        break;
                    }

                    if (fa * fc < 0) {
                        b = c;
                        fb = fc;
                    } else {
                        a = c;
                        fa = fc;
                    }
                }
            }
        }

        /* ---------- REGLA FALSA ---------- */

        else if (metodo === "regla_falsa") {
            let a = x0;
            let b = x1;

            let fa = f({ x: a });
            let fb = f({ x: b });

            if (fa === 0) {
                raiz = a;
                convergio = true;
            } else if (fb === 0) {
                raiz = b;
                convergio = true;
            } else {
                if (fa * fb > 0 && autoIntervalo) {
                    const intervalo = buscarIntervalo(f, a, b);

                    if (intervalo) {
                        a = intervalo.a;
                        b = intervalo.b;
                        fa = f({ x: a });
                        fb = f({ x: b });

                        mensaje = "Se encontró automáticamente un intervalo adecuado.";
                    }
                }

                if (fa * fb > 0) {
                    throw new Error(
                        "Regla Falsa necesita un intervalo con cambio de signo. " +
                        "No se encontró una raíz encerrada."
                    );
                }

                let anterior = null;

                for (let i = 1; i <= maxIter; i++) {
                    const denominador = fa - fb;

                    if (Math.abs(denominador) < EPSILON) {
                        throw new Error("Denominador demasiado pequeño en Regla Falsa.");
                    }

                    const c = (a * fb - b * fa) / denominador;
                    const fc = f({ x: c });

                    const error = anterior === null
                        ? Math.abs(b - a)
                        : Math.abs(c - anterior);

                    iteraciones.push({
                        i, a, b, x: c, fx: fc, error
                    });

                    raiz = c;

                    if (Math.abs(fc) <= tolerancia || error <= tolerancia) {
                        convergio = true;
                        break;
                    }

                    if (fa * fc < 0) {
                        b = c;
                        fb = fc;
                    } else {
                        a = c;
                        fa = fc;
                    }

                    anterior = c;
                }
            }
        }

        /* ---------- SECANTE ---------- */

        else if (metodo === "secante") {
            let anterior = x0;
            let actual = x1;

            for (let i = 1; i <= maxIter; i++) {
                const fAnterior = f({ x: anterior });
                const fActual = f({ x: actual });

                const denominador = fActual - fAnterior;
                const escala = Math.max(
                    1,
                    Math.abs(fActual),
                    Math.abs(fAnterior)
                );

                if (Math.abs(denominador) < EPSILON * escala) {
                    throw new Error(
                        "El denominador de Secante es demasiado pequeño. " +
                        "Prueba con otros valores iniciales."
                    );
                }

                const siguiente = actual -
                    fActual * (actual - anterior) / denominador;

                if (!Number.isFinite(siguiente) || Math.abs(siguiente) > 1e12) {
                    throw new Error(
                        "El método Secante está divergiendo. Revisa los valores iniciales."
                    );
                }

                const fsiguiente = f({ x: siguiente });
                const error = Math.abs(siguiente - actual);

                iteraciones.push({
                    i,
                    x: siguiente,
                    fx: fsiguiente,
                    error
                });

                raiz = siguiente;

                if (
                    Math.abs(fsiguiente) <= tolerancia ||
                    error <= tolerancia
                ) {
                    convergio = true;
                    break;
                }

                anterior = actual;
                actual = siguiente;
            }
        }

        /* ---------- NEWTON-RAPHSON ---------- */

        else if (metodo === "newton") {
            let x = x0;

            for (let i = 1; i <= maxIter; i++) {
                const fx = f({ x });
                const dfx = derivadaNumerica(f, x);

                if (!Number.isFinite(dfx) || Math.abs(dfx) < EPSILON) {
                    throw new Error(
                        "La derivada es cero o demasiado pequeña. " +
                        "Prueba con otro valor inicial."
                    );
                }

                const siguiente = x - fx / dfx;

                if (!Number.isFinite(siguiente) || Math.abs(siguiente) > 1e12) {
                    throw new Error("Newton-Raphson está divergiendo.");
                }

                const fSiguiente = f({ x: siguiente });
                const error = Math.abs(siguiente - x);

                iteraciones.push({
                    i,
                    x: siguiente,
                    fx: fSiguiente,
                    error
                });

                raiz = siguiente;

                if (
                    Math.abs(fSiguiente) <= tolerancia ||
                    error <= tolerancia
                ) {
                    convergio = true;
                    break;
                }

                x = siguiente;
            }
        }

        /* ---------- NEWTON-RAPHSON MODIFICADO ---------- */

        else if (metodo === "newton_mod") {
            let x = x0;

            for (let i = 1; i <= maxIter; i++) {
                const fx = f({ x });
                const dfx = derivadaNumerica(f, x);
                const d2fx = segundaDerivadaNumerica(f, x);

                const denominador = dfx * dfx - fx * d2fx;

                if (
                    !Number.isFinite(denominador) ||
                    Math.abs(denominador) < EPSILON
                ) {
                    throw new Error(
                        "El denominador de Newton Modificado es demasiado pequeño."
                    );
                }

                const siguiente = x - (fx * dfx) / denominador;

                if (!Number.isFinite(siguiente) || Math.abs(siguiente) > 1e12) {
                    throw new Error("Newton Modificado está divergiendo.");
                }

                const fSiguiente = f({ x: siguiente });
                const error = Math.abs(siguiente - x);

                iteraciones.push({
                    i,
                    x: siguiente,
                    fx: fSiguiente,
                    error
                });

                raiz = siguiente;

                if (
                    Math.abs(fSiguiente) <= tolerancia ||
                    error <= tolerancia
                ) {
                    convergio = true;
                    break;
                }

                x = siguiente;
            }
        }

        if (raiz === null || !Number.isFinite(raiz)) {
            throw new Error("No se pudo obtener una aproximación válida.");
        }

        const valorFinal = f({ x: raiz });

        let html = `
            <div class="result-message ${convergio ? "result-success" : "result-warning"}">
                <strong>${convergio ? "Método convergente" : "Máximo de iteraciones alcanzado"}</strong>
                <div class="mt-2">Raíz aproximada: <strong>x = ${formatear(raiz)}</strong></div>
                <div>f(x) = ${formatear(valorFinal, 10)}</div>
                <div>Iteraciones realizadas: ${iteraciones.length}</div>
                ${mensaje ? `<div class="mt-2">${mensaje}</div>` : ""}
            </div>
        `;

        html += `<table>
            <thead><tr>`;

        if (metodo === "biseccion" || metodo === "regla_falsa") {
            html += `
                <th>Iter.</th>
                <th>a</th>
                <th>b</th>
                <th>c</th>
                <th>f(c)</th>
                <th>Error</th>
            </tr></thead><tbody>`;

            iteraciones.forEach(it => {
                html += `
                    <tr>
                        <td>${it.i}</td>
                        <td>${formatear(it.a, 6)}</td>
                        <td>${formatear(it.b, 6)}</td>
                        <td>${formatear(it.x, 8)}</td>
                        <td>${formatear(it.fx, 6)}</td>
                        <td>${formatear(it.error, 8)}</td>
                    </tr>
                `;
            });
        } else {
            html += `
                <th>Iter.</th>
                <th>xᵢ</th>
                <th>f(xᵢ)</th>
                <th>Error</th>
            </tr></thead><tbody>`;

            iteraciones.forEach(it => {
                html += `
                    <tr>
                        <td>${it.i}</td>
                        <td>${formatear(it.x, 8)}</td>
                        <td>${formatear(it.fx, 8)}</td>
                        <td>${formatear(it.error, 8)}</td>
                    </tr>
                `;
            });
        }

        html += "</tbody></table>";
        contenedor.innerHTML = html;

        graficarFuncion(
            "eq-plot",
            f,
            raiz,
            Math.min(x0, x1),
            Math.max(x0, x1)
        );

    } catch (error) {
        mostrarMensaje("eq-results", error.message);
    }
}

/* =========================================
   GRÁFICOS DE FUNCIONES
========================================= */

function graficarFuncion(id, f, punto = null, inicio = null, fin = null) {
    if (!window.Plotly) return;

    let minimo;
    let maximo;

    if (
        inicio !== null &&
        fin !== null &&
        Number.isFinite(inicio) &&
        Number.isFinite(fin) &&
        inicio !== fin
    ) {
        minimo = inicio;
        maximo = fin;
    } else if (punto !== null) {
        minimo = punto - 5;
        maximo = punto + 5;
    } else {
        minimo = -5;
        maximo = 5;
    }

    const xs = [];
    const ys = [];

    const cantidad = 160;

    for (let i = 0; i <= cantidad; i++) {
        const x = minimo + (maximo - minimo) * i / cantidad;

        try {
            const y = f({ x });

            if (Number.isFinite(y)) {
                xs.push(x);
                ys.push(y);
            } else {
                xs.push(x);
                ys.push(null);
            }
        } catch {
            xs.push(x);
            ys.push(null);
        }
    }

    const datos = [{
        x: xs,
        y: ys,
        type: "scatter",
        mode: "lines",
        name: "f(x)",
        line: { color: "#60a5fa", width: 2 }
    }];

    if (punto !== null && Number.isFinite(punto)) {
        try {
            const yPunto = f({ x: punto });

            datos.push({
                x: [punto],
                y: [yPunto],
                type: "scatter",
                mode: "markers",
                name: "Aproximación",
                marker: { color: "#34d399", size: 11 }
            });
        } catch {
            // No se agrega el punto si no se puede evaluar.
        }
    }

    Plotly.newPlot(id, datos, {
        paper_bgcolor: "transparent",
        plot_bgcolor: "transparent",
        font: { color: "#f8fafc", size: 11 },
        margin: { t: 20, r: 15, b: 40, l: 45 },
        xaxis: { gridcolor: "#334155", zerolinecolor: "#64748b" },
        yaxis: { gridcolor: "#334155", zerolinecolor: "#64748b" },
        legend: { orientation: "h" }
    }, {
        responsive: true,
        displayModeBar: false
    });
}

/* =========================================
   MÓDULO 2: INTERPOLACIÓN
========================================= */

function calcularInterpolacion() {
    try {
        const metodo = document.getElementById("interp-method").value;

        const xEval = validarNumero(
            document.getElementById("interp-xval").value,
            "El punto x*"
        );

        const filas = document.querySelectorAll("#puntos-container .point-row");

        let puntos = [];

        filas.forEach(fila => {
            const inputs = fila.querySelectorAll("input");

            puntos.push({
                x: validarNumero(inputs[0].value, "La coordenada x"),
                y: validarNumero(inputs[1].value, "La coordenada y")
            });
        });

        if (puntos.length < 2) {
            throw new Error("Se necesitan al menos dos puntos.");
        }

        puntos.sort((a, b) => a.x - b.x);

        for (let i = 1; i < puntos.length; i++) {
            if (Math.abs(puntos[i].x - puntos[i - 1].x) < EPSILON) {
                throw new Error("No puede haber dos puntos con la misma coordenada x.");
            }
        }

        const x = puntos.map(p => p.x);
        const y = puntos.map(p => p.y);
        const n = puntos.length;

        let tabla = Array.from(
            { length: n },
            () => Array(n).fill(0)
        );

        for (let i = 0; i < n; i++) {
            tabla[i][0] = y[i];
        }

        /* Diferencias divididas de Newton */

        for (let j = 1; j < n; j++) {
            for (let i = 0; i < n - j; i++) {
                tabla[i][j] =
                    (tabla[i + 1][j - 1] - tabla[i][j - 1]) /
                    (x[i + j] - x[i]);
            }
        }

        let resultado = 0;
        let html = "";
        let coeficientes = tabla[0];

        /* Diferencias finitas progresivas */

        if (metodo === "fin_progresivas") {
            const h = x[1] - x[0];

            for (let i = 1; i < n - 1; i++) {
                const paso = x[i + 1] - x[i];

                if (Math.abs(paso - h) > 1e-7) {
                    throw new Error(
                        "Diferencias finitas progresivas requiere puntos igualmente espaciados."
                    );
                }
            }

            let diferencias = Array.from(
                { length: n },
                () => Array(n).fill(0)
            );

            for (let i = 0; i < n; i++) {
                diferencias[i][0] = y[i];
            }

            for (let j = 1; j < n; j++) {
                for (let i = 0; i < n - j; i++) {
                    diferencias[i][j] =
                        diferencias[i + 1][j - 1] -
                        diferencias[i][j - 1];
                }
            }

            const s = (xEval - x[0]) / h;

            resultado = diferencias[0][0];

            let producto = 1;
            let factorial = 1;

            for (let j = 1; j < n; j++) {
                producto *= s - (j - 1);
                factorial *= j;

                resultado +=
                    producto * diferencias[0][j] / factorial;
            }

            html += `<p class="text-indigo-300 font-semibold mb-3">
                Newton progresivo: P(${xEval}) = ${formatear(resultado)}
            </p>`;

            html += construirTablaDiferencias(diferencias, x, "Δ");
        }

        /* Diferencias finitas regresivas */

        else if (metodo === "fin_regresivas") {
            const h = x[1] - x[0];

            for (let i = 1; i < n - 1; i++) {
                const paso = x[i + 1] - x[i];

                if (Math.abs(paso - h) > 1e-7) {
                    throw new Error(
                        "Diferencias finitas regresivas requiere puntos igualmente espaciados."
                    );
                }
            }

            let diferencias = Array.from(
                { length: n },
                () => Array(n).fill(0)
            );

            for (let i = 0; i < n; i++) {
                diferencias[i][0] = y[i];
            }

            for (let j = 1; j < n; j++) {
                for (let i = j; i < n; i++) {
                    diferencias[i][j] =
                        diferencias[i][j - 1] -
                        diferencias[i - 1][j - 1];
                }
            }

            const s = (xEval - x[n - 1]) / h;

            resultado = diferencias[n - 1][0];

            let producto = 1;
            let factorial = 1;

            for (let j = 1; j < n; j++) {
                producto *= s + (j - 1);
                factorial *= j;

                resultado +=
                    producto * diferencias[n - 1][j] / factorial;
            }

            html += `<p class="text-indigo-300 font-semibold mb-3">
                Newton regresivo: P(${xEval}) = ${formatear(resultado)}
            </p>`;

            html += construirTablaDiferencias(diferencias, x, "∇");
        }

        /* Newton por diferencias divididas */

        else if (metodo === "newton_div") {
            resultado = evaluarNewton(coeficientes, x, xEval);

            html += `<p class="text-indigo-300 font-semibold mb-3">
                Newton por diferencias divididas: P(${xEval}) = ${formatear(resultado)}
            </p>`;

            html += `<table><thead><tr>
                <th>xᵢ</th>
                <th>f[xᵢ]</th>`;

            for (let j = 1; j < n; j++) {
                html += `<th>Orden ${j}</th>`;
            }

            html += `</tr></thead><tbody>`;

            for (let i = 0; i < n; i++) {
                html += `<tr><td>${formatear(x[i], 5)}</td>`;

                for (let j = 0; j < n - i; j++) {
                    html += `<td>${formatear(tabla[i][j], 6)}</td>`;
                }

                html += "</tr>";
            }

            html += "</tbody></table>";
        }

        /* Lagrange */

        else if (metodo === "lagrange") {
            resultado = evaluarLagrange(x, y, xEval);

            html += `<p class="text-indigo-300 font-semibold mb-3">
                Lagrange: P(${xEval}) = ${formatear(resultado)}
            </p>`;

            html += `<table><thead><tr>
                <th>i</th>
                <th>xᵢ</th>
                <th>yᵢ</th>
                <th>Lᵢ(x*)</th>
                <th>yᵢ · Lᵢ(x*)</th>
            </tr></thead><tbody>`;

            for (let i = 0; i < n; i++) {
                let Li = 1;

                for (let j = 0; j < n; j++) {
                    if (i !== j) {
                        Li *= (xEval - x[j]) / (x[i] - x[j]);
                    }
                }

                html += `
                    <tr>
                        <td>${i}</td>
                        <td>${formatear(x[i], 5)}</td>
                        <td>${formatear(y[i], 5)}</td>
                        <td>${formatear(Li, 6)}</td>
                        <td>${formatear(y[i] * Li, 6)}</td>
                    </tr>
                `;
            }

            html += "</tbody></table>";
        }

        if (!Number.isFinite(resultado)) {
            throw new Error("El resultado de interpolación no es finito.");
        }

        document.getElementById("interp-results").innerHTML = html;

        const curvaX = [];
        const curvaY = [];

        const minimo = x[0];
        const maximo = x[n - 1];

        for (let i = 0; i <= 150; i++) {
            const xp = minimo + (maximo - minimo) * i / 150;

            const yp = metodo === "lagrange"
                ? evaluarLagrange(x, y, xp)
                : evaluarNewton(coeficientes, x, xp);

            curvaX.push(xp);
            curvaY.push(yp);
        }

        Plotly.newPlot("interp-plot", [
            {
                x: curvaX,
                y: curvaY,
                type: "scatter",
                mode: "lines",
                name: "Polinomio",
                line: { color: "#818cf8", width: 2 }
            },
            {
                x,
                y,
                type: "scatter",
                mode: "markers",
                name: "Puntos dados",
                marker: { color: "#f59e0b", size: 9 }
            },
            {
                x: [xEval],
                y: [resultado],
                type: "scatter",
                mode: "markers",
                name: "Evaluación",
                marker: { color: "#34d399", size: 11 }
            }
        ], {
            paper_bgcolor: "transparent",
            plot_bgcolor: "transparent",
            font: { color: "#f8fafc", size: 11 },
            margin: { t: 20, r: 15, b: 40, l: 45 },
            xaxis: { gridcolor: "#334155" },
            yaxis: { gridcolor: "#334155" },
            legend: { orientation: "h" }
        }, {
            responsive: true,
            displayModeBar: false
        });

    } catch (error) {
        mostrarMensaje("interp-results", error.message);
    }
}

function evaluarNewton(coeficientes, x, valor) {
    let resultado = coeficientes[coeficientes.length - 1];

    for (let i = coeficientes.length - 2; i >= 0; i--) {
        resultado =
            coeficientes[i] +
            (valor - x[i]) * resultado;
    }

    return resultado;
}

function evaluarLagrange(x, y, valor) {
    let resultado = 0;

    for (let i = 0; i < x.length; i++) {
        let Li = 1;

        for (let j = 0; j < x.length; j++) {
            if (i !== j) {
                Li *= (valor - x[j]) / (x[i] - x[j]);
            }
        }

        resultado += y[i] * Li;
    }

    return resultado;
}

function construirTablaDiferencias(tabla, x, simbolo) {
    let html = `<table><thead><tr>
        <th>xᵢ</th><th>yᵢ</th>`;

    for (let j = 1; j < x.length; j++) {
        html += `<th>${simbolo}${j}y</th>`;
    }

    html += "</tr></thead><tbody>";

    for (let i = 0; i < x.length; i++) {
        html += `<tr>
            <td>${formatear(x[i], 5)}</td>
            <td>${formatear(tabla[i][0], 5)}</td>`;

        for (let j = 1; j < x.length; j++) {
            html += `<td>${
                j <= i && Number.isFinite(tabla[i][j])
                    ? formatear(tabla[i][j], 5)
                    : ""
            }</td>`;
        }

        html += "</tr>";
    }

    html += "</tbody></table>";

    return html;
}

/* =========================================
   MÓDULO 3: INTEGRACIÓN
========================================= */

function toggleTipoIntegral() {
    const tipo = document.getElementById("int-tipo").value;

    const panel1d = document.getElementById("panel-1d");
    const panel2d = document.getElementById("panel-2d");
    const panelN = document.getElementById("div-n-intervalos");

    if (tipo === "1d") {
        panel1d.classList.remove("hidden");
        panel2d.classList.add("hidden");
    } else {
        panel1d.classList.add("hidden");
        panel2d.classList.remove("hidden");
    }

    const metodo = document.getElementById("int-method").value;

    if (panelN) {
        panelN.style.display =
            metodo === "Gauss 1D" ? "none" : "block";
    }
}

document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("int-method").addEventListener("change", () => {
        const metodo = document.getElementById("int-method").value;

        document.getElementById("div-n-intervalos").style.display =
            metodo === "Gauss 1D" ? "none" : "block";
    });
});

function calcularIntegracion() {
    const tipo = document.getElementById("int-tipo").value;

    try {
        if (tipo === "1d") {
            calcularIntegral1D();
        } else {
            calcularIntegral2D();
        }
    } catch (error) {
        mostrarMensaje("int-results", error.message);
    }
}

/* =========================================
   INTEGRACIÓN 1D
========================================= */

function calcularIntegral1D() {
    const expresion = document.getElementById("int-func").value;
    const metodo = document.getElementById("int-method").value;

    const a = validarNumero(
        document.getElementById("int-a").value,
        "El límite a"
    );

    const b = validarNumero(
        document.getElementById("int-b").value,
        "El límite b"
    );

    const n = Number(document.getElementById("int-n").value);

    if (a === b) {
        throw new Error("Los límites de integración no pueden ser iguales.");
    }

    if (
        metodo !== "Gauss 1D" &&
        (!Number.isInteger(n) || n < 1 || n > 10000)
    ) {
        throw new Error("El número de intervalos debe ser un entero entre 1 y 10000.");
    }

    if (metodo === "Simpson 1/3" && n % 2 !== 0) {
        throw new Error("Simpson 1/3 requiere un número par de intervalos.");
    }

    if (metodo === "Simpson 3/8" && n % 3 !== 0) {
        throw new Error("Simpson 3/8 requiere un número de intervalos múltiplo de 3.");
    }

    const f = crearFuncion(expresion);

    let resultado = 0;
    let tabla = [];

    /* Trapecio compuesto */

    if (metodo === "trapecio") {
        const h = (b - a) / n;

        let suma = f({ x: a }) + f({ x: b });

        tabla.push({
            i: 0,
            x: a,
            fx: f({ x: a }),
            coef: 1
        });

        for (let i = 1; i < n; i++) {
            const xi = a + i * h;
            const fxi = f({ x: xi });

            suma += 2 * fxi;

            tabla.push({
                i,
                x: xi,
                fx: fxi,
                coef: 2
            });
        }

        tabla.push({
            i: n,
            x: b,
            fx: f({ x: b }),
            coef: 1
        });

        resultado = h * suma / 2;
    }

    /* Simpson 1/3 */

    else if (metodo === "Simpson 1/3") {
        const h = (b - a) / n;

        let suma = f({ x: a }) + f({ x: b });

        tabla.push({
            i: 0,
            x: a,
            fx: f({ x: a }),
            coef: 1
        });

        for (let i = 1; i < n; i++) {
            const xi = a + i * h;
            const fxi = f({ x: xi });
            const coef = i % 2 === 0 ? 2 : 4;

            suma += coef * fxi;

            tabla.push({
                i,
                x: xi,
                fx: fxi,
                coef
            });
        }

        tabla.push({
            i: n,
            x: b,
            fx: f({ x: b }),
            coef: 1
        });

        resultado = h * suma / 3;
    }

    /* Simpson 3/8 */

    else if (metodo === "Simpson 3/8") {
        const h = (b - a) / n;

        let suma = f({ x: a }) + f({ x: b });

        tabla.push({
            i: 0,
            x: a,
            fx: f({ x: a }),
            coef: 1
        });

        for (let i = 1; i < n; i++) {
            const xi = a + i * h;
            const fxi = f({ x: xi });
            const coef = i % 3 === 0 ? 2 : 3;

            suma += coef * fxi;

            tabla.push({
                i,
                x: xi,
                fx: fxi,
                coef
            });
        }

        tabla.push({
            i: n,
            x: b,
            fx: f({ x: b }),
            coef: 1
        });

        resultado = 3 * h * suma / 8;
    }

    /* Gauss-Legendre de 2 puntos */

    else if (metodo === "Gauss 1D") {
        const nodos = [
            -1 / Math.sqrt(3),
            1 / Math.sqrt(3)
        ];

        const pesos = [1, 1];

        const centro = (a + b) / 2;
        const mitad = (b - a) / 2;

        let suma = 0;

        for (let i = 0; i < 2; i++) {
            const xi = centro + mitad * nodos[i];
            const fxi = f({ x: xi });

            suma += pesos[i] * fxi;

            tabla.push({
                i: i + 1,
                x: xi,
                fx: fxi,
                coef: pesos[i]
            });
        }

        resultado = mitad * suma;
    }

    if (!Number.isFinite(resultado)) {
        throw new Error("La integral produjo un resultado no finito.");
    }

    let html = `
        <div class="result-message result-success">
            <strong>Resultado de la integral:</strong>
            <div class="text-lg mt-2">${formatear(resultado, 10)}</div>
            <div class="text-xs mt-1">Método: ${metodo}</div>
        </div>
    `;

    html += `<table>
        <thead><tr>
            <th>i</th>
            <th>xᵢ</th>
            <th>f(xᵢ)</th>
            <th>Coeficiente</th>
        </tr></thead><tbody>`;

    tabla.forEach(fila => {
        html += `
            <tr>
                <td>${fila.i}</td>
                <td>${formatear(fila.x, 7)}</td>
                <td>${formatear(fila.fx, 8)}</td>
                <td>${fila.coef}</td>
            </tr>
        `;
    });

    html += "</tbody></table>";

    document.getElementById("int-results").innerHTML = html;

    graficarIntegral1D(f, a, b);
}

function graficarIntegral1D(f, a, b) {
    if (!window.Plotly) return;

    const xs = [];
    const ys = [];

    const minimo = Math.min(a, b);
    const maximo = Math.max(a, b);

    for (let i = 0; i <= 150; i++) {
        const x = minimo + (maximo - minimo) * i / 150;

        try {
            xs.push(x);
            ys.push(f({ x }));
        } catch {
            xs.push(x);
            ys.push(null);
        }
    }

    Plotly.newPlot("int-plot", [{
        x: xs,
        y: ys,
        type: "scatter",
        mode: "lines",
        fill: "tozeroy",
        name: "f(x)",
        line: { color: "#34d399", width: 2 }
    }], {
        paper_bgcolor: "transparent",
        plot_bgcolor: "transparent",
        font: { color: "#f8fafc", size: 11 },
        margin: { t: 20, r: 15, b: 40, l: 45 },
        xaxis: { gridcolor: "#334155" },
        yaxis: { gridcolor: "#334155" }
    }, {
        responsive: true,
        displayModeBar: false
    });
}

/* =========================================
   INTEGRACIÓN DOBLE: GAUSS 2D
========================================= */

function calcularIntegral2D() {
    const expresion = document.getElementById("int2d-func").value;

    const ax = validarNumero(
        document.getElementById("int2d-ax").value,
        "El límite inferior de x"
    );

    const bx = validarNumero(
        document.getElementById("int2d-bx").value,
        "El límite superior de x"
    );

    const cy = validarNumero(
        document.getElementById("int2d-cy").value,
        "El límite inferior de y"
    );

    const dy = validarNumero(
        document.getElementById("int2d-dy").value,
        "El límite superior de y"
    );

    const cantidad = Number(
        document.getElementById("int2d-puntos").value
    );

    if (ax === bx || cy === dy) {
        throw new Error("Los límites de integración no pueden ser iguales.");
    }

    const f = crearFuncion(expresion);

    let nodos;
    let pesos;

    if (cantidad === 2) {
        nodos = [
            -1 / Math.sqrt(3),
            1 / Math.sqrt(3)
        ];

        pesos = [1, 1];
    } else {
        nodos = [
            -Math.sqrt(3 / 5),
            0,
            Math.sqrt(3 / 5)
        ];

        pesos = [
            5 / 9,
            8 / 9,
            5 / 9
        ];
    }

    const wx = (bx - ax) / 2;
    const mx = (bx + ax) / 2;

    const wy = (dy - cy) / 2;
    const my = (dy + cy) / 2;

    let suma = 0;
    let tabla = [];

    for (let i = 0; i < cantidad; i++) {
        for (let j = 0; j < cantidad; j++) {
            const xi = mx + wx * nodos[i];
            const yi = my + wy * nodos[j];

            const valor = f({ x: xi, y: yi });

            const producto =
                pesos[i] * pesos[j] * valor;

            suma += producto;

            tabla.push({
                i: i + 1,
                j: j + 1,
                xi,
                yi,
                pesoX: pesos[i],
                pesoY: pesos[j],
                valor,
                producto
            });
        }
    }

    const resultado = wx * wy * suma;

    if (!Number.isFinite(resultado)) {
        throw new Error("La integral doble produjo un resultado no finito.");
    }

    let html = `
        <div class="result-message result-success">
            <strong>Resultado de la integral doble:</strong>
            <div class="text-lg mt-2">${formatear(resultado, 10)}</div>
            <div class="text-xs mt-1">
                Cuadratura de Gauss ${cantidad} × ${cantidad}
            </div>
        </div>
    `;

    html += `<table>
        <thead><tr>
            <th>i, j</th>
            <th>xᵢ</th>
            <th>yⱼ</th>
            <th>Peso x</th>
            <th>Peso y</th>
            <th>f(xᵢ,yⱼ)</th>
            <th>Producto</th>
        </tr></thead><tbody>`;

    tabla.forEach(fila => {
        html += `
            <tr>
                <td>(${fila.i}, ${fila.j})</td>
                <td>${formatear(fila.xi, 5)}</td>
                <td>${formatear(fila.yi, 5)}</td>
                <td>${formatear(fila.pesoX, 5)}</td>
                <td>${formatear(fila.pesoY, 5)}</td>
                <td>${formatear(fila.valor, 7)}</td>
                <td>${formatear(fila.producto, 7)}</td>
            </tr>
        `;
    });

    html += "</tbody></table>";

    document.getElementById("int-results").innerHTML = html;

    graficarIntegral2D(f, ax, bx, cy, dy);
}

function graficarIntegral2D(f, ax, bx, cy, dy) {
    if (!window.Plotly) return;

    const xs = [];
    const ys = [];
    const z = [];

    const cantidad = 25;

    for (let i = 0; i < cantidad; i++) {
        const x = ax + (bx - ax) * i / (cantidad - 1);
        xs.push(x);
    }

    for (let j = 0; j < cantidad; j++) {
        const y = cy + (dy - cy) * j / (cantidad - 1);
        ys.push(y);

        const fila = [];

        for (let i = 0; i < cantidad; i++) {
            try {
                fila.push(f({ x: xs[i], y }));
            } catch {
                fila.push(null);
            }
        }

        z.push(fila);
    }

    Plotly.newPlot("int-plot", [{
        x: xs,
        y: ys,
        z,
        type: "surface",
        colorscale: "Viridis"
    }], {
        paper_bgcolor: "transparent",
        plot_bgcolor: "transparent",
        font: { color: "#f8fafc", size: 11 },
        margin: { t: 20, r: 10, b: 30, l: 30 },
        scene: {
            xaxis: { title: "X", gridcolor: "#334155" },
            yaxis: { title: "Y", gridcolor: "#334155" },
            zaxis: { title: "f(x,y)", gridcolor: "#334155" }
        }
    }, {
        responsive: true,
        displayModeBar: false
    });
}