let musicas = [];
let cacheAtivo = true;

// ========== DADOS EMBUTIDOS (FALLBACK OFFLINE) ==========
// Estes dados garantem que o app funcione mesmo sem internet na primeira vez
const DADOS_EMBUTIDOS = [
    { id: 1, artista: "ANA CASTELA", nome: "NOSSO QUADRO", codigo: "21223", favorita: false },
    { id: 2, artista: "JORGE E MATEUS", nome: "200 POR HORA", codigo: "1761", favorita: false },
    { id: 3, artista: "CLÉBER E CAUAN", nome: "200 REAIS", codigo: "11669", favorita: false },
    { id: 4, artista: "TAYLOR SWIFT", nome: "22 TWENTY TWO", codigo: "20244", favorita: false },
    { id: 5, artista: "MATO GROSSO E MATHIAS", nome: "24 HORAS DE AMOR", codigo: "15601", favorita: false },
    { id: 6, artista: "AMADO BATISTA", nome: "24 HORAS NO AR", codigo: "4060", favorita: false },
    { id: 7, artista: "LUDMILLA", nome: "24 HORAS POR DIA", codigo: "10318", favorita: false },
    { id: 8, artista: "JASON MRAZ", nome: "93 MILLION MILES", codigo: "19081", favorita: false },
    { id: 9, artista: "THALLES ROBERTO", nome: "A ALEGRIA ESTÁ NO CORAÇÃO", codigo: "20397", favorita: false },
    { id: 10, artista: "FUNDO DE QUINTAL", nome: "A AMIZADE", codigo: "3861", favorita: false },
    { id: 11, artista: "6L6", nome: "DECLARAÇÃO", codigo: "10004", favorita: false },
    { id: 12, artista: "A BANDA MAIS BONITA DA CIDADE", nome: "ORAÇÃO", codigo: "2748", favorita: false },
    { id: 13, artista: "A BANDA MAIS BONITA DA CIDADE", nome: "CANÇÃO PRA NÃO VOLTAR", codigo: "15450", favorita: false },
    { id: 14, artista: "A COR DO SOM", nome: "ABRI A PORTA", codigo: "6402", favorita: false },
    { id: 15, artista: "A COR DO SOM", nome: "MENINO DEUS", codigo: "7175", favorita: false }
];

// ========== GERENCIAMENTO DE CACHE OFFLINE ==========

// Salvar todas as músicas no cache local
function salvarCacheMusicas() {
    if (musicas.length > 0) {
        const cache = {
            data: musicas,
            timestamp: new Date().getTime(),
            total: musicas.length
        };
        localStorage.setItem("lumake_cache", JSON.stringify(cache));
        console.log(`✅ Cache salvo com ${musicas.length} músicas`);
    }
}

// Carregar músicas do cache local
function carregarCacheMusicas() {
    const cacheSalvo = localStorage.getItem("lumake_cache");
    if (cacheSalvo) {
        const cache = JSON.parse(cacheSalvo);
        musicas = cache.data;
        console.log(`📀 Cache carregado: ${musicas.length} músicas (salvo em ${new Date(cache.timestamp).toLocaleString()})`);
        return true;
    }
    return false;
}

// Carregar dados embutidos (fallback)
function carregarDadosEmbutidos() {
    musicas = JSON.parse(JSON.stringify(DADOS_EMBUTIDOS));
    console.log(`📦 Dados embutidos carregados: ${musicas.length} músicas`);
    salvarCacheMusicas();
}

// Verificar se tem internet
function temInternet() {
    return navigator.onLine;
}

// ========= CARREGAR PLANILHA COM CACHE E DADOS EMBUTIDOS =========
async function carregarMusicasDaPlanilha() {
    // Primeiro, tenta carregar do cache local
    if (carregarCacheMusicas()) {
        console.log("📀 Usando dados do cache");
        atualizarEstatisticas();
        renderizarCatalogo();
        renderizarFavoritas();
        renderizarResultadosBusca(document.getElementById("search-input")?.value || "");
        renderizarBarraLetras();
        
        // Se tiver internet, tenta atualizar em segundo plano
        if (temInternet()) {
            atualizarDadosOnline();
        }
        return;
    }
    
    // Se não tem cache, carrega os dados embutidos (garante offline na primeira vez)
    console.log("📦 Nenhum cache encontrado - usando dados embutidos");
    carregarDadosEmbutidos();
    
    atualizarEstatisticas();
    renderizarCatalogo();
    renderizarFavoritas();
    renderizarResultadosBusca(document.getElementById("search-input")?.value || "");
    renderizarBarraLetras();
    
    // Se tiver internet, tenta atualizar com dados mais recentes
    if (temInternet()) {
        atualizarDadosOnline();
    } else {
        mostrarIndicadorCache(false);
    }
}

// Atualizar dados online em segundo plano
async function atualizarDadosOnline() {
    try {
        const url = "https://docs.google.com/spreadsheets/d/e/2PACX-1vTlpvfS6wXp-xJ66K2kp4AJXJ0oK0aZWWKmGt72iLCQav5Dxx56_BzoqznCPi11YA/pub?output=csv";
        
        console.log("🌐 Atualizando dados da planilha...");
        
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        
        const csvText = await response.text();
        
        const linhas = csvText.split(/\r?\n/).filter(l => l.trim());
        if (linhas.length === 0) throw new Error("Planilha vazia");
        
        const novasMusicas = [];
        
        for (let i = 1; i < linhas.length; i++) {
            const colunas = linhas[i].split(",");
            
            const artistaParts = [colunas[1], colunas[2], colunas[3]].filter(v => v && v.trim());
            const codigoParts = [colunas[4], colunas[5], colunas[6], colunas[7]].filter(v => v && v.trim());
            const musicaParts = [colunas[9], colunas[10], colunas[11], colunas[12]].filter(v => v && v.trim());
            
            const artista = artistaParts.join(" ").trim();
            const codigo = codigoParts.join(" ").trim();
            const nome = musicaParts.join(" ").trim();
            
            if (nome || artista) {
                novasMusicas.push({
                    id: novasMusicas.length + 1,
                    artista: artista || "Artista não informado",
                    nome: nome || "Música sem nome",
                    codigo: codigo || "---",
                    favorita: false
                });
            }
        }
        
        if (novasMusicas.length > 0) {
            // Preservar favoritos antigos
            const favoritosAntigos = new Map();
            musicas.forEach(m => {
                if (m.favorita) favoritosAntigos.set(m.codigo, true);
            });
            
            // Aplicar favoritos nas novas músicas
            novasMusicas.forEach(m => {
                if (favoritosAntigos.has(m.codigo)) {
                    m.favorita = true;
                }
            });
            
            musicas = novasMusicas;
            console.log(`✅ Planilha atualizada: ${musicas.length} músicas`);
            
            // Salvar no cache
            salvarCacheMusicas();
            
            // Recarregar telas
            atualizarEstatisticas();
            renderizarCatalogo();
            renderizarFavoritas();
            renderizarResultadosBusca(document.getElementById("search-input")?.value || "");
            renderizarBarraLetras();
            mostrarIndicadorCache(true);
        }
        
    } catch (erro) {
        console.error("❌ Erro ao atualizar dados online:", erro);
        mostrarIndicadorCache(false);
    }
}

// Mostrar indicador de status
function mostrarIndicadorCache(online) {
    const header = document.querySelector(".header");
    if (!header) return;
    
    const indicadorAntigo = document.getElementById("cache-indicator");
    if (indicadorAntigo) indicadorAntigo.remove();
    
    const indicador = document.createElement("div");
    indicador.id = "cache-indicator";
    indicador.style.cssText = `
        font-size: 10px;
        text-align: center;
        padding: 4px 10px;
        margin-top: 8px;
        border-radius: 20px;
        display: inline-block;
        width: auto;
        margin-left: auto;
        margin-right: auto;
    `;
    
    if (online) {
        indicador.innerHTML = "🟢 Dados atualizados";
        indicador.style.background = "#0a3d2a";
        indicador.style.color = "#4ade80";
    } else {
        indicador.innerHTML = "💾 Modo offline - usando dados salvos";
        indicador.style.background = "#3d2a0a";
        indicador.style.color = "#fbbf24";
    }
    
    const logoSub = document.querySelector(".logo-sub");
    if (logoSub && logoSub.parentElement) {
        logoSub.parentElement.style.position = "relative";
        logoSub.parentElement.appendChild(indicador);
    }
    
    setTimeout(() => {
        if (indicador) indicador.style.opacity = "0";
        setTimeout(() => {
            if (indicador && indicador.remove) indicador.remove();
        }, 1000);
    }, 4000);
}

// Monitorar conexão
function initMonitorConexao() {
    window.addEventListener("online", () => {
        console.log("🟢 Internet conectada - atualizando dados...");
        mostrarIndicadorCache(true);
        atualizarDadosOnline();
    });
    
    window.addEventListener("offline", () => {
        console.log("🔴 Internet desconectada - modo offline");
        mostrarIndicadorCache(false);
    });
}

// Atualizar estatísticas
function atualizarEstatisticas() {
    const artistasUnicos = [...new Set(musicas.map(m => m.artista))];
    const elMusicas = document.getElementById("sobre-musicas");
    const elArtistas = document.getElementById("sobre-artistas");
    if (elMusicas) elMusicas.textContent = musicas.length;
    if (elArtistas) elArtistas.textContent = artistasUnicos.length;
}

// ========== FAVORITOS ==========
function salvarFavoritos() {
    const favoritas = musicas.filter(m => m.favorita).map(m => ({ id: m.id, codigo: m.codigo }));
    localStorage.setItem("lumake_favoritas", JSON.stringify(favoritas));
    salvarCacheMusicas();
}

function carregarFavoritos() {
    const salvas = localStorage.getItem("lumake_favoritas");
    if (salvas) {
        const idsFavoritos = JSON.parse(salvas);
        musicas.forEach(m => {
            m.favorita = idsFavoritos.some(f => f.id === m.id || f.codigo === m.codigo);
        });
    }
}

function toggleFavorito(id) {
    const musica = musicas.find(m => m.id === id);
    if (musica) {
        musica.favorita = !musica.favorita;
        salvarFavoritos();
        renderizarCatalogo();
        renderizarFavoritas();
        renderizarResultadosBusca(document.getElementById("search-input")?.value || "");
    }
}

// ========== ORDENAR POR ARTISTA ==========
function ordenarPorArtista(lista) {
    return [...lista].sort((a, b) => a.artista.localeCompare(b.artista, 'pt'));
}

function agruparPorLetraArtista(lista) {
    const grupos = {};
    lista.forEach(musica => {
        const letra = musica.artista.charAt(0).toUpperCase();
        if (!grupos[letra]) grupos[letra] = [];
        grupos[letra].push(musica);
    });
    return grupos;
}

function ordenarPorNome(lista) {
    return [...lista].sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
}

// ========== RENDERIZAR CATÁLOGO ==========
function renderizarCatalogo() {
    const container = document.getElementById("catalogo-container");
    if (!container) return;

    const ordenadas = ordenarPorArtista(musicas);
    const grupos = agruparPorLetraArtista(ordenadas);
    const letrasOrdenadas = Object.keys(grupos).sort();

    if (letrasOrdenadas.length === 0) {
        container.innerHTML = '<div class="sem-resultados">Nenhuma música encontrada</div>';
        return;
    }

    container.innerHTML = "";
    letrasOrdenadas.forEach(letra => {
        const section = document.createElement("div");
        section.innerHTML = `<div class="category-letter">${letra}</div>`;
        grupos[letra].forEach(musica => {
            const item = document.createElement("div");
            item.className = "musica-item";
            item.innerHTML = `
                <div class="musica-info">
                    <div class="musica-artista">${musica.artista}</div>
                    <div class="musica-nome">${musica.nome}</div>
                    <div class="musica-codigo">Código: ${musica.codigo}</div>
                </div>
                <button class="favoritar-btn" data-id="${musica.id}">${musica.favorita ? '❤️' : '🤍'}</button>
            `;
            const btn = item.querySelector(".favoritar-btn");
            btn.addEventListener("click", (e) => {
                e.stopPropagation();
                toggleFavorito(musica.id);
            });
            section.appendChild(item);
        });
        container.appendChild(section);
    });
}

// ========== RENDERIZAR RESULTADOS DA BUSCA ==========
function renderizarResultadosBusca(termo) {
    const container = document.getElementById("resultados-area");
    if (!container) return;

    if (!termo || termo.trim() === "") {
        container.innerHTML = `
            <div class="result-header">
                <div class="result-title">RESULTADOS DA BUSCA</div>
                <div class="result-count">Digite algo para pesquisar</div>
            </div>
        `;
        return;
    }

    function normalizarTexto(texto) {
        return texto.toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");
    }

    const termoNormalizado = normalizarTexto(termo);
    
    const resultados = musicas.filter(m => {
        const artistaNorm = normalizarTexto(m.artista);
        const nomeNorm = normalizarTexto(m.nome);
        const codigoNorm = m.codigo.toLowerCase();
        
        return artistaNorm.includes(termoNormalizado) ||
               nomeNorm.includes(termoNormalizado) ||
               codigoNorm.includes(termoNormalizado);
    });

    const ordenados = ordenarPorArtista(resultados);

    container.innerHTML = `
        <div class="result-header">
            <div class="result-title">RESULTADOS DA BUSCA</div>
            <div class="result-count">${ordenados.length} música${ordenados.length !== 1 ? 's' : ''} encontrada${ordenados.length !== 1 ? 's' : ''}</div>
        </div>
        <div id="resultados-lista"></div>
    `;

    const listaContainer = document.getElementById("resultados-lista");
    if (ordenados.length === 0) {
        listaContainer.innerHTML = '<div class="sem-resultados">Nenhuma música encontrada</div>';
        return;
    }

    ordenados.forEach(musica => {
        const item = document.createElement("div");
        item.className = "musica-item";
        item.innerHTML = `
            <div class="musica-info">
                <div class="musica-artista">${musica.artista}</div>
                <div class="musica-nome">${musica.nome}</div>
                <div class="musica-codigo">Código: ${musica.codigo}</div>
            </div>
            <button class="favoritar-btn" data-id="${musica.id}">${musica.favorita ? '❤️' : '🤍'}</button>
        `;
        const btn = item.querySelector(".favoritar-btn");
        btn.addEventListener("click", (e) => {
            e.stopPropagation();
            toggleFavorito(musica.id);
        });
        listaContainer.appendChild(item);
    });
}

// ========== RENDERIZAR FAVORITAS ==========
function renderizarFavoritas() {
    const container = document.getElementById("favoritas-container");
    if (!container) return;

    const favoritas = musicas.filter(m => m.favorita);

    if (favoritas.length === 0) {
        container.innerHTML = '<div class="empty-state">❤️ Nenhuma música favoritada ainda</div>';
        return;
    }

    const ordenadas = ordenarPorArtista(favoritas);
    const grupos = agruparPorLetraArtista(ordenadas);
    const letrasOrdenadas = Object.keys(grupos).sort();

    container.innerHTML = "";
    letrasOrdenadas.forEach(letra => {
        const section = document.createElement("div");
        section.innerHTML = `<div class="category-letter">${letra}</div>`;
        grupos[letra].forEach(musica => {
            const item = document.createElement("div");
            item.className = "musica-item";
            item.innerHTML = `
                <div class="musica-info">
                    <div class="musica-artista">${musica.artista}</div>
                    <div class="musica-nome">${musica.nome}</div>
                    <div class="musica-codigo">Código: ${musica.codigo}</div>
                </div>
                <button class="favoritar-btn" data-id="${musica.id}">❤️</button>
            `;
            const btn = item.querySelector(".favoritar-btn");
            btn.addEventListener("click", (e) => {
                e.stopPropagation();
                toggleFavorito(musica.id);
            });
            section.appendChild(item);
        });
        container.appendChild(section);
    });
}

// ========== BARRA DE LETRAS E NÚMEROS ==========
function renderizarBarraLetras() {
    const numeros = ["0","1","2","3","4","5","6","7","8","9"];
    const letras = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
    const itens = [...numeros, ...letras];
    
    const container = document.getElementById("alphabet-bar");
    if (!container) return;
    
    const itensExistentes = new Set();
    musicas.forEach(musica => {
        const primeiroChar = musica.artista.charAt(0).toUpperCase();
        if (primeiroChar.match(/[0-9]/)) {
            itensExistentes.add(primeiroChar);
        } else if (primeiroChar.match(/[A-Z]/)) {
            itensExistentes.add(primeiroChar);
        }
    });
    
    container.innerHTML = itens.map(item => {
        const existe = itensExistentes.has(item);
        return `<div class="letter ${existe ? 'active' : 'inactive'}" data-letter="${item}">${item}</div>`;
    }).join("");

    document.querySelectorAll(".letter.active").forEach(letterDiv => {
        letterDiv.addEventListener("click", () => {
            const letra = letterDiv.dataset.letter;
            const target = Array.from(document.querySelectorAll(".category-letter")).find(el => el.textContent === letra);
            if (target) {
                target.scrollIntoView({ behavior: "smooth", block: "start" });
            }
        });
    });
}

// ========== NAVEGAÇÃO POR TELAS ==========
function initNavegacao() {
    const navItems = document.querySelectorAll(".nav-item");
    const screens = {
        search: document.getElementById("screen-search"),
        catalogo: document.getElementById("screen-catalogo"),
        favoritas: document.getElementById("screen-favoritas"),
        sobre: document.getElementById("screen-sobre")
    };
    const alphabetBar = document.getElementById("alphabet-bar");

    function showScreen(screenName) {
        Object.keys(screens).forEach(key => {
            if (screens[key]) screens[key].classList.remove("active");
        });
        if (screens[screenName]) screens[screenName].classList.add("active");

        navItems.forEach(item => {
            item.classList.remove("active");
            if (item.dataset.screen === screenName) {
                item.classList.add("active");
            }
        });

        if (screenName === "catalogo") {
            if (alphabetBar) alphabetBar.style.display = "flex";
            renderizarCatalogo();
        } else if (screenName === "favoritas") {
            if (alphabetBar) alphabetBar.style.display = "none";
            renderizarFavoritas();
        } else if (screenName === "search") {
            if (alphabetBar) alphabetBar.style.display = "none";
            const input = document.getElementById("search-input");
            if (input) renderizarResultadosBusca(input.value);
        } else {
            if (alphabetBar) alphabetBar.style.display = "none";
        }
    }

    navItems.forEach(item => {
        item.addEventListener("click", () => {
            showScreen(item.dataset.screen);
        });
    });

    const verTodasBtn = document.getElementById("ver-todas-btn");
    if (verTodasBtn) {
        verTodasBtn.addEventListener("click", () => {
            showScreen("catalogo");
        });
    }
}

// ========== PESQUISA ==========
function initPesquisa() {
    const input = document.getElementById("search-input");
    if (!input) return;

    function pesquisar() {
        renderizarResultadosBusca(input.value);
    }

    input.addEventListener("input", pesquisar);
    input.addEventListener("keyup", (e) => {
        if (e.key === "Enter") pesquisar();
    });
}

// ========== WHATSAPP ==========
function initWhatsApp() {
    const btn = document.getElementById("fale-conosco");
    if (!btn) return;
    const numero = "5519991954968";
    const mensagem = "Olá! Gostaria de mais informações sobre o Lumakê.";
    btn.addEventListener("click", () => {
        window.open(`https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`, "_blank");
    });
}

// ========== INSTAGRAM ==========
function initInstagram() {
    const btn = document.getElementById("instagram-btn");
    if (!btn) return;
    const instagramUrl = "https://www.instagram.com/lumake.limeira";
    btn.addEventListener("click", () => {
        window.open(instagramUrl, "_blank");
    });
}

// ========== INICIALIZAR ==========
async function iniciarApp() {
    await carregarMusicasDaPlanilha();
    carregarFavoritos();
    renderizarBarraLetras();
    initNavegacao();
    initPesquisa();
    initWhatsApp();
    initInstagram();
    initMonitorConexao();
}

iniciarApp();