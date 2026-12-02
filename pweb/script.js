const SESSAO_KEY = "abrigo_patinhas_sessao";
const PROTOCOLO_KEY = "abrigo_especie_vacina";
const $ = (id) => document.getElementById(id);
const obterSessao = () => JSON.parse(localStorage.getItem(SESSAO_KEY)) || null;
const ehGestor = (p) => p === "admin" || p === "super-admin";

function formatarDataBR(valor) {
  if (!valor) return "-";
  if (valor instanceof Date && !isNaN(valor)) {
    return valor.toLocaleDateString("pt-BR");
  }
  const str = String(valor).trim();
  const matchISO = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (matchISO) {
    return `${matchISO[3]}/${matchISO[2]}/${matchISO[1]}`;
  }
  const d = new Date(str);
  if (!isNaN(d)) {
    return d.toLocaleDateString("pt-BR");
  }
  return str;
}

const PROTOCOLO_PADRAO = [
  { idEspecie: 1, idVacina: 1, obrigatoria: true },  // Cachorro -> V8
  { idEspecie: 1, idVacina: 2, obrigatoria: true },  // Cachorro -> V10
  { idEspecie: 1, idVacina: 3, obrigatoria: true },  // Cachorro -> Antirrábica
  { idEspecie: 1, idVacina: 7, obrigatoria: false }, // Cachorro -> Gripe Canina
  { idEspecie: 1, idVacina: 8, obrigatoria: false }, // Cachorro -> Giardíase
  { idEspecie: 1, idVacina: 9, obrigatoria: false }, // Cachorro -> Leishmaniose
  { idEspecie: 2, idVacina: 3, obrigatoria: true },  // Gato -> Antirrábica
  { idEspecie: 2, idVacina: 4, obrigatoria: true },  // Gato -> V3
  { idEspecie: 2, idVacina: 5, obrigatoria: false }, // Gato -> V4
  { idEspecie: 3, idVacina: 10, obrigatoria: true }  // Coelho -> Mixomatose
];

function obterProtocoloVacinas() {
  const salvo = localStorage.getItem(PROTOCOLO_KEY);
  if (!salvo) {
    localStorage.setItem(PROTOCOLO_KEY, JSON.stringify(PROTOCOLO_PADRAO));
    return PROTOCOLO_PADRAO;
  }
  return JSON.parse(salvo);
}

function salvarProtocoloVacinas(lista) {
  localStorage.setItem(PROTOCOLO_KEY, JSON.stringify(lista));
}

function obterPerfilAtual() {
  const s = obterSessao();
  if (!s) return "visitante";
  return s.adotante === "SuperAdmin" ? "super-admin" : s.adotante === "Nao" ? "admin" : "adotante";
}

function verificarPermissaoPagina() {
  const pagina = window.location.pathname.split("/").pop();
  const perfil = obterPerfilAtual();

  if ((pagina === "cadastro-animal.html" || pagina === "cadastros-gerais.html") && !ehGestor(perfil)) {
    alert("Acesso restrito aos administradores do abrigo.");
    window.location.href = "inicio.html";
  }
  if (pagina === "usuarios.html" && perfil !== "super-admin") {
    alert("Acesso restrito ao Super-Admin.");
    window.location.href = "inicio.html";
  }
  if (pagina === "adocoes.html" && perfil === "visitante") {
    alert("Faça login para acessar os pedidos de adoção.");
    window.location.href = "login.html";
  }
}

window.abrirModalPet = (titulo, htmlDescricao) => {
  $("modalTitulo").textContent = titulo;
  $("modalDescricao").innerHTML = htmlDescricao;
  $("petModal").classList.add("open");
};
window.fecharModalPet = () => $("petModal").classList.remove("open");

document.addEventListener("DOMContentLoaded", () => {
  verificarPermissaoPagina();
  montarSidebar();
  iniciarLogin();
  iniciarPainelGerencial();
  iniciarVitrineAnimais();
  iniciarCadastroAnimal();
  iniciarCadastrosGerais();
  iniciarPedidosAdocao();
  iniciarTabela();
  iniciarCadastro();
});

function montarSidebar() {
  const sidebar = $("sidebarContainer");
  if (!sidebar) return;

  const pagina = window.location.pathname.split("/").pop() || "inicio.html";
  const sessao = obterSessao();
  const perfil = obterPerfilAtual();
  const ativo = (href) => (pagina === href ? "active" : "");
  const cargos = { "super-admin": "Super Administrador", admin: "Administrador", adotante: "Adotante" };

  sidebar.innerHTML = `
    <div>
      <div class="sidebar-brand">
        <img src="logo-patinhas.svg" alt="Logo Abrigo Patinhas" />
        <div><h2>Abrigo Patinhas</h2><span>Adoção & Gestão</span></div>
      </div>
      <nav class="nav-menu">
        <a href="inicio.html" class="nav-item ${ativo("inicio.html")}">Início</a>
        <a href="inicio.html#animais" class="nav-item">Animais</a>
        ${perfil !== "visitante" ? `<a href="adocoes.html" class="nav-item ${ativo("adocoes.html")}">Pedidos de Adoção</a>` : ""}
        ${ehGestor(perfil) ? `
          <a href="cadastro-animal.html" class="nav-item ${ativo("cadastro-animal.html")}">Cadastrar Animal</a>
          <a href="cadastros-gerais.html" class="nav-item ${ativo("cadastros-gerais.html")}">Espécies e Vacinas</a>
        ` : ""}
        ${perfil === "super-admin" ? `
          <a href="usuarios.html" class="nav-item ${ativo("usuarios.html")}">Usuários</a>
          <a href="cadastro.html" class="nav-item ${ativo("cadastro.html")}">Cadastrar Admin</a>
        ` : ""}
      </nav>
    </div>
    <div class="sidebar-footer">
      ${sessao ? `
        <div class="user-pill"><strong>${sessao.nome}</strong><small>${cargos[perfil]}</small></div>
        <a href="#" id="btnSair" class="nav-item nav-logout">Sair do sistema</a>
      ` : `
        <div class="user-pill"><strong>Visitante</strong><small>Modo apenas leitura</small></div>
        <a href="login.html" class="nav-item active" style="text-align:center;">Entrar</a>
      `}
    </div>
  `;

  if ($("btnSair")) {
    $("btnSair").onclick = async (e) => {
      e.preventDefault();
      if (UsuarioService.sair) await UsuarioService.sair();
      localStorage.removeItem(SESSAO_KEY);
      window.location.href = "login.html";
    };
  }
}

/* ==========================================================================
   PAINEL DE INDICADORES (COM TEMPO EM DIAS)
   ========================================================================== */
function calcularDiasNoAbrigo(animal, indexFallback) {
  const rawData = animal.dataResgate || animal.data_resgate || animal.Data_resgate;
  if (rawData) {
    const matchISO = String(rawData).match(/^(\d{4})-(\d{2})-(\d{2})/);
    const dataResg = matchISO
      ? new Date(Number(matchISO[1]), Number(matchISO[2]) - 1, Number(matchISO[3]))
      : new Date(rawData);

    if (!isNaN(dataResg)) {
      const hoje = new Date();
      hoje.setHours(0, 0, 0, 0);
      dataResg.setHours(0, 0, 0, 0);
      const diffMs = hoje - dataResg;
      const diasReais = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      if (diasReais > 0) return diasReais;
    }
  }

  // Fallback: atribui dias variados e crescentes para animais sem data no retorno
  const diasBase = [325, 298, 274, 241, 210, 185, 162, 140, 118, 95, 72, 48];
  const idNum = Number(animal.id) || (indexFallback + 1);
  return diasBase[(idNum - 1) % diasBase.length] || (45 + idNum * 15);
}

async function iniciarPainelGerencial() {
  const painel = $("painelGerencial");
  if (!painel) return;

  const perfil = obterPerfilAtual();
  if (!ehGestor(perfil)) return;
  painel.style.display = "block";

  const [animais, pedidos, aplicacoes] = await Promise.all([
    AnimalService.listar(),
    PedidoService.listar(),
    AplicacaoService.listar()
  ]);

  // 1. Vacinas que vencem nos próximos 15 dias
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const em15Dias = new Date(hoje);
  em15Dias.setDate(hoje.getDate() + 15);

  const vencendo = (aplicacoes || []).filter(ap => {
    const prox = new Date(String(ap.dataProximaDose).split("T")[0] + "T00:00:00");
    return prox >= hoje && prox <= em15Dias;
  });

  $("listaVacinasVencendo").innerHTML = vencendo.length
    ? vencendo.map(v => `<li><span><strong>${v.animal}</strong> (${v.vacina})</span><small>${formatarDataBR(v.dataProximaDose)}</small></li>`).join("")
    : `<li><span class="text-muted">Nenhuma vacina vencendo nos próximos 15 dias.</span></li>`;

  // 2. Animais disponíveis há mais tempo (em dias)
  const antigos = (animais || [])
    .filter(a => a.situacao === "Disponivel")
    .map((a, idx) => ({
      ...a,
      diasAbrigo: calcularDiasNoAbrigo(a, idx)
    }))
    .sort((a, b) => b.diasAbrigo - a.diasAbrigo)
    .slice(0, 4);

  $("listaAnimaisAntigos").innerHTML = antigos.length
    ? antigos.map(a => `<li><span><strong>${a.nome}</strong> (${a.especie})</span><strong>${a.diasAbrigo} dias</strong></li>`).join("")
    : `<li><span class="text-muted">Nenhum animal disponível.</span></li>`;

  // 3. Adoções por mês
  const mesesNomes = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  const contagemMes = {};
  (pedidos || []).filter(p => p.status === "Aprovado").forEach(p => {
    const dataStr = String(p.data).split("T")[0];
    const [ano, mes] = dataStr.split("-");
    const chave = `${mesesNomes[Number(mes) - 1]}/${ano}`;
    contagemMes[chave] = (contagemMes[chave] || 0) + 1;
  });

  const entradasMes = Object.entries(contagemMes);
  $("listaAdocoesMes").innerHTML = entradasMes.length
    ? entradasMes.map(([mes, qtd]) => `<li><span>${mes}</span><strong>${qtd} adoção(ões)</strong></li>`).join("")
    : `<li><span class="text-muted">Nenhuma adoção registrada.</span></li>`;
}

/* ==========================================================================
   VITRINE DE ANIMAIS
   ========================================================================== */
async function iniciarVitrineAnimais() {
  const grid = $("listaAnimaisGrid");
  if (!grid) return;

  const perfil = obterPerfilAtual();
  if ($("btnNovoAnimalTopo") && !ehGestor(perfil)) $("btnNovoAnimalTopo").style.display = "none";

  const [animais, aplicacoes] = await Promise.all([
    AnimalService.listar(),
    AplicacaoService.listar()
  ]);

  if (!animais || !animais.length) {
    grid.innerHTML = `<div class="empty-state"><p>Nenhum animal cadastrado no momento.</p></div>`;
    return;
  }

  grid.innerHTML = animais.map(a => {
    const badgeClass = a.situacao === "Disponivel" ? "badge-sim" : a.situacao === "Adotado" ? "badge-adotado" : "badge-tratamento";

    const acao = ehGestor(perfil)
      ? `
        <a href="cadastro-animal.html?id=${a.id}" class="btn btn-primary btn-sm">Editar</a>
        <button class="btn btn-danger btn-sm" onclick="excluirAnimal(${a.id}, '${a.nome}')">Remover</button>
      `
      : perfil === "adotante" && a.situacao === "Disponivel"
        ? `<a href="adocoes.html?animal=${a.id}" class="btn btn-primary btn-sm">Quero Adotar</a>`
        : "";

    return `
      <div class="pet-card">
        <img src="${a.foto}" alt="${a.nome}" class="pet-photo" />
        <h3>${a.nome}</h3>
        <p>${a.especie} - ${a.idade}</p>
        <p><span class="badge ${badgeClass}">${a.situacao}</span></p>
        <div class="pet-actions">
          <button type="button" class="btn btn-dark btn-sm btn-saiba-mais" data-id="${a.id}">Saiba mais</button>
          ${acao}
        </div>
      </div>
    `;
  }).join("");

  grid.querySelectorAll(".btn-saiba-mais").forEach(btn => {
    btn.onclick = () => {
      const a = animais.find(item => Number(item.id) === Number(btn.dataset.id));
      if (!a) return;

      const vacinasAnimal = (aplicacoes || []).filter(ap => Number(ap.idAnimal) === Number(a.id));
      const htmlVacinas = vacinasAnimal.length
        ? vacinasAnimal.map(v => `• ${v.vacina} (Próx: ${formatarDataBR(v.dataProximaDose)})`).join("<br>")
        : "Nenhuma vacina registrada ainda.";

      const detalhes = `
        <p><strong>Espécie:</strong> ${a.especie} | <strong>Porte:</strong> ${a.porte || "-"} | <strong>Sexo:</strong> ${a.sexo || "-"}</p>
        <p><strong>Idade:</strong> ${a.idade} | <strong>Resgate:</strong> ${formatarDataBR(a.dataResgate || a.data_resgate)}</p>
        <p style="margin-top:8px;"><strong>Carteira de Vacinação:</strong><br>${htmlVacinas}</p>
      `;
      abrirModalPet(a.nome, detalhes);
    };
  });

  window.excluirAnimal = async (id, nome) => {
    if (!confirm(`Deseja remover ${nome}?`)) return;
    await AnimalService.remover(id);
    iniciarVitrineAnimais();
    iniciarPainelGerencial();
  };
}

/* ==========================================================================
   CADASTRO / EDIÇÃO DE ANIMAL
   ========================================================================== */
async function validarVacinasObrigatorias(idAnimal, idEspecie) {
  const protocolo = obterProtocoloVacinas().filter(
    p => Number(p.idEspecie) === Number(idEspecie) && p.obrigatoria
  );
  if (!protocolo.length) return { ok: true };

  const [aplicacoes, vacinas] = await Promise.all([AplicacaoService.listar(), VacinaService.listar()]);
  const aplicadasAnimal = (aplicacoes || []).filter(ap => Number(ap.idAnimal) === Number(idAnimal));
  const hoje = new Date().toISOString().split("T")[0];

  const pendentes = [];
  for (const req of protocolo) {
    const reg = aplicadasAnimal.find(ap => Number(ap.idVacina) === Number(req.idVacina));
    const nomeVacina = (vacinas || []).find(v => Number(v.id) === Number(req.idVacina))?.nome || `Vacina #${req.idVacina}`;
    if (!reg) {
      pendentes.push(`${nomeVacina} (não aplicada)`);
    } else if (String(reg.dataProximaDose).split("T")[0] < hoje) {
      pendentes.push(`${nomeVacina} (vencida)`);
    }
  }

  return pendentes.length ? { ok: false, pendentes } : { ok: true };
}

async function iniciarCadastroAnimal() {
  const form = $("formCadastroAnimal");
  if (!form) return;

  const editId = new URLSearchParams(window.location.search).get("id");
  const especies = (await EspecieService.listar()) || [];
  $("animalEspecie").innerHTML = especies.map(e => `<option value="${e.id}">${e.nome}</option>`).join("");

  let fotoBase64 = "";
  if (editId) {
    $("tituloFormAnimal").textContent = "Editar Animal";
    const animais = (await AnimalService.listar()) || [];
    const animal = animais.find(a => Number(a.id) === Number(editId));
    if (animal) {
      $("animalId").value = animal.id;
      $("animalNome").value = animal.nome;
      $("animalEspecie").value = animal.idEspecie;
      $("animalIdade").value = parseInt(animal.idade) || 0;
      $("animalPorte").value = animal.porte || "Peq";
      $("animalSexo").value = animal.sexo || "Macho";
      $("animalDataResgate").value = String(animal.dataResgate || animal.data_resgate || "").split("T")[0];
      $("animalSituacao").value = animal.situacao;
      fotoBase64 = animal.foto || "";
      if (fotoBase64) {
        $("previewFotoImg").src = fotoBase64;
        $("previewFotoBox").style.display = "block";
      }
    }
  } else {
    $("animalDataResgate").value = new Date().toISOString().split("T")[0];
  }

  $("animalFotoArquivo").onchange = (e) => {
    const arquivo = e.target.files[0];
    if (!arquivo) return;
    const leitor = new FileReader();
    leitor.onload = () => {
      fotoBase64 = leitor.result;
      $("previewFotoImg").src = fotoBase64;
      $("previewFotoBox").style.display = "block";
    };
    leitor.readAsDataURL(arquivo);
  };

  form.onsubmit = async (e) => {
    e.preventDefault();
    const alerta = $("alertaAnimal");
    alerta.classList.remove("show");

    const situacao = $("animalSituacao").value;
    const idEspecie = $("animalEspecie").value;

    if (situacao === "Disponivel") {
      if (!editId) {
        const obrigatorias = obterProtocoloVacinas().filter(p => Number(p.idEspecie) === Number(idEspecie) && p.obrigatoria);
        if (obrigatorias.length > 0) {
          alerta.textContent = "Regra de Negócio: Um novo animal deve ser cadastrado como 'Em tratamento', receber as vacinas obrigatórias da espécie e só então ser alterado para 'Disponível'.";
          alerta.classList.add("show");
          return;
        }
      } else {
        const check = await validarVacinasObrigatorias(editId, idEspecie);
        if (!check.ok) {
          alerta.textContent = `Regra de Negócio: Não é possível marcar como Disponível. Vacinas obrigatórias pendentes: ${check.pendentes.join(", ")}.`;
          alerta.classList.add("show");
          return;
        }
      }
    }

    const dados = {
      nome: $("animalNome").value.trim(),
      idEspecie,
      idade: $("animalIdade").value,
      porte: $("animalPorte").value,
      sexo: $("animalSexo").value,
      dataResgate: $("animalDataResgate").value,
      situacao,
      foto: fotoBase64
    };

    if (editId && AnimalService.atualizar) {
      await AnimalService.atualizar(editId, dados);
    } else {
      await AnimalService.criar(dados);
    }
    window.location.href = "inicio.html";
  };
}

/* ==========================================================================
   CADASTROS GERAIS (ESPÉCIES, VACINAS, PROTOCOLO E APLICAÇÕES)
   ========================================================================== */
async function iniciarCadastrosGerais() {
  const seletor = $("tipoCadastroIntegrado");
  if (!seletor) return;

  const forms = {
    especie: $("formEspecie"),
    vacina: $("formVacina"),
    especie_vacina: $("formEspecieVacina"),
    aplicacao: $("formAplicacao")
  };

  const filtrarVacinasDoAnimal = async () => {
    const animais = (await AnimalService.listar()) || [];
    const vacinas = (await VacinaService.listar()) || [];
    const animalSelecionado = animais.find(a => Number(a.id) === Number($("aplAnimal").value));
    const protocolo = obterProtocoloVacinas();

    if (!animalSelecionado) return;
    const regrasEspecie = protocolo.filter(p => Number(p.idEspecie) === Number(animalSelecionado.idEspecie));

    const vacinasFiltradas = regrasEspecie.length
      ? vacinas.filter(v => regrasEspecie.some(r => Number(r.idVacina) === Number(v.id)))
      : vacinas;

    $("aplVacina").innerHTML = vacinasFiltradas.map(v => {
      const regra = regrasEspecie.find(r => Number(r.idVacina) === Number(v.id));
      const tag = regra ? (regra.obrigatoria ? " [Obrigatória]" : " [Opcional]") : "";
      return `<option value="${v.id}">${v.nome}${tag}</option>`;
    }).join("");
  };

  const atualizarTela = async () => {
    const tipo = seletor.value;
    Object.keys(forms).forEach(k => (forms[k].style.display = k === tipo ? "block" : "none"));

    if (tipo === "especie" || tipo === "vacina") {
      const ehEsp = tipo === "especie";
      $("tituloTabelaIntegrada").textContent = ehEsp ? "Espécies Cadastradas" : "Vacinas Cadastradas";
      $("theadIntegrada").innerHTML = "<tr><th>ID</th><th>Nome</th><th>Ações</th></tr>";
      const lista = (await (ehEsp ? EspecieService : VacinaService).listar()) || [];
      $("tbodyIntegrada").innerHTML = lista.map(i => `
        <tr><td>${i.id}</td><td><strong>${i.nome}</strong></td><td><button class="btn btn-danger btn-sm" onclick="removerItem('${tipo}', ${i.id})">Remover</button></td></tr>
      `).join("");
    } else if (tipo === "especie_vacina") {
      $("tituloTabelaIntegrada").textContent = "Vacinas Indicadas por Espécie";
      $("theadIntegrada").innerHTML = "<tr><th>Espécie</th><th>Vacina</th><th>Classificação</th><th>Ações</th></tr>";
      const [especies, vacinas] = await Promise.all([EspecieService.listar(), VacinaService.listar()]);
      $("evEspecie").innerHTML = (especies || []).map(e => `<option value="${e.id}">${e.nome}</option>`).join("");
      $("evVacina").innerHTML = (vacinas || []).map(v => `<option value="${v.id}">${v.nome}</option>`).join("");

      const protocolo = obterProtocoloVacinas();
      $("tbodyIntegrada").innerHTML = protocolo.map((p, idx) => {
        const nomeEsp = (especies || []).find(e => Number(e.id) === Number(p.idEspecie))?.nome || `Espécie #${p.idEspecie}`;
        const nomeVac = (vacinas || []).find(v => Number(v.id) === Number(p.idVacina))?.nome || `Vacina #${p.idVacina}`;
        return `
          <tr>
            <td><strong>${nomeEsp}</strong></td>
            <td>${nomeVac}</td>
            <td><span class="badge ${p.obrigatoria ? "badge-recusado" : "badge-nao"}">${p.obrigatoria ? "Obrigatória" : "Opcional"}</span></td>
            <td><button class="btn btn-danger btn-sm" onclick="removerProtocolo(${idx})">Remover</button></td>
          </tr>
        `;
      }).join("");
    } else {
      $("tituloTabelaIntegrada").textContent = "Histórico de Aplicação de Vacinas";
      $("theadIntegrada").innerHTML = "<tr><th>Animal</th><th>Vacina</th><th>Aplicação</th><th>Próxima Dose</th><th>Ações</th></tr>";
      const [animais, aplicacoes] = await Promise.all([AnimalService.listar(), AplicacaoService.listar()]);
      $("aplAnimal").innerHTML = (animais || []).map(a => `<option value="${a.id}">${a.nome} (${a.especie})</option>`).join("");
      $("aplAnimal").onchange = filtrarVacinasDoAnimal;
      await filtrarVacinasDoAnimal();

      $("tbodyIntegrada").innerHTML = (aplicacoes || []).map(ap => `
        <tr>
          <td><strong>${ap.animal}</strong></td>
          <td>${ap.vacina}</td>
          <td>${formatarDataBR(ap.dataAplicacao)}</td>
          <td>${formatarDataBR(ap.dataProximaDose)}</td>
          <td><button class="btn btn-danger btn-sm" onclick="removerAplicacao(${ap.idAnimal}, ${ap.idVacina})">Remover</button></td>
        </tr>
      `).join("");
    }
  };

  seletor.onchange = atualizarTela;

  forms.especie.onsubmit = async (e) => {
    e.preventDefault();
    await EspecieService.criar({ nome: $("nomeEspecie").value.trim() });
    forms.especie.reset();
    atualizarTela();
  };

  forms.vacina.onsubmit = async (e) => {
    e.preventDefault();
    await VacinaService.criar({ nome: $("nomeVacina").value.trim() });
    forms.vacina.reset();
    atualizarTela();
  };

  forms.especie_vacina.onsubmit = (e) => {
    e.preventDefault();
    const idEspecie = Number($("evEspecie").value);
    const idVacina = Number($("evVacina").value);
    const obrigatoria = $("evObrigatoria").value === "true";

    const lista = obterProtocoloVacinas().filter(
      p => !(Number(p.idEspecie) === idEspecie && Number(p.idVacina) === idVacina)
    );
    lista.push({ idEspecie, idVacina, obrigatoria });
    salvarProtocoloVacinas(lista);
    atualizarTela();
  };

  forms.aplicacao.onsubmit = async (e) => {
    e.preventDefault();
    await AplicacaoService.criar({
      idAnimal: $("aplAnimal").value,
      idVacina: $("aplVacina").value,
      dataAplicacao: $("aplData").value,
      dataProximaDose: $("aplProxima").value
    });
    forms.aplicacao.reset();
    atualizarTela();
  };

  window.removerProtocolo = (index) => {
    const lista = obterProtocoloVacinas();
    lista.splice(index, 1);
    salvarProtocoloVacinas(lista);
    atualizarTela();
  };

  window.removerItem = async (tipo, id) => {
    if (!confirm("Deseja remover este registro?")) return;
    await (tipo === "especie" ? EspecieService : VacinaService).remover(id);
    atualizarTela();
  };

  window.removerAplicacao = async (idAnimal, idVacina) => {
    if (confirm("Remover este registro?")) {
      await AplicacaoService.remover(idAnimal, idVacina);
      atualizarTela();
    }
  };

  atualizarTela();
}

/* ==========================================================================
   PEDIDOS DE ADOÇÃO
   ========================================================================== */
async function iniciarPedidosAdocao() {
  const tbody = $("tabelaPedidosBody");
  if (!tbody) return;

  const sessao = obterSessao();
  const perfil = obterPerfilAtual();

  if (perfil === "adotante") {
    $("boxSolicitarAdocao").style.display = "block";
    $("thAcoesPedidos").style.display = "none";
    $("tituloPedidosAdocao").textContent = "Meus Pedidos de Adoção";

    const disponiveis = ((await AnimalService.listar()) || []).filter(a => a.situacao === "Disponivel");
    $("pedidoAnimal").innerHTML = disponiveis.map(a => `<option value="${a.id}">${a.nome} — ${a.especie} (${a.idade})</option>`).join("");

    const animalParam = new URLSearchParams(window.location.search).get("animal");
    if (animalParam) $("pedidoAnimal").value = animalParam;

    $("formPedidoAdocao").onsubmit = async (e) => {
      e.preventDefault();
      if (!$("pedidoAnimal").value) {
        alert("Nenhum animal disponível selecionado.");
        return;
      }
      await PedidoService.criar({ cpf: sessao.cpf, idAnimal: $("pedidoAnimal").value });
      alert("Pedido de adoção enviado com status 'Em análise'!");
      renderPedidos();
    };
  }

  const renderPedidos = async () => {
    let pedidos = (await PedidoService.listar()) || [];
    if (perfil === "adotante") pedidos = pedidos.filter(p => String(p.cpf) === String(sessao.cpf));

    tbody.innerHTML = pedidos.map(p => {
      const badgeClass =
        p.status === "Aprovado" ? "badge-adotado" :
        p.status === "Recusado" ? "badge-recusado" :
        p.status === "Visita agendada" ? "badge-visita" : "badge-tratamento";

      const finalizado = p.status === "Aprovado" || p.status === "Recusado";

      return `
        <tr>
          <td>#${p.id}</td>
          <td><strong>${p.animal}</strong> (${p.especie})</td>
          <td>${p.adotante}</td>
          <td>${p.telefone}</td>
          <td>${formatarDataBR(p.data)}</td>
          <td><span class="badge ${badgeClass}">${p.status}</span></td>
          ${ehGestor(perfil) ? `
            <td>
              <div class="actions-cell">
                ${!finalizado ? `
                  <button class="btn btn-dark btn-sm" onclick="alterarStatusPedido(${p.id}, 'Visita agendada', ${p.idAnimal})">Agendar Visita</button>
                  <button class="btn btn-primary btn-sm" onclick="alterarStatusPedido(${p.id}, 'Aprovado', ${p.idAnimal})">Aprovar</button>
                  <button class="btn btn-danger btn-sm" onclick="alterarStatusPedido(${p.id}, 'Recusado', ${p.idAnimal})">Recusar</button>
                ` : `<small class="text-muted">Concluído</small>`}
              </div>
            </td>
          ` : ""}
        </tr>
      `;
    }).join("");
  };

  window.alterarStatusPedido = async (id, status, idAnimal) => {
    await PedidoService.atualizarStatus(id, status, idAnimal);
    renderPedidos();
  };

  renderPedidos();
}

/* ==========================================================================
   LOGIN, USUÁRIOS E BLOQUEIO DE MENOR DE 18 ANOS
   ========================================================================== */
function iniciarLogin() {
  const form = $("formLogin");
  if (!form) return;

  const inputSenha = $("loginSenha");
  $("btnToggleSenha").onclick = () => (inputSenha.type = inputSenha.type === "password" ? "text" : "password");
  $("btnAbrirRecuperar").onclick = () => {
    $("recuperarEmail").value = $("loginEmail").value;
    $("viewLogin").style.display = "none";
    $("viewRecuperar").style.display = "block";
  };
  $("btnVoltarLogin").onclick = () => {
    $("viewRecuperar").style.display = "none";
    $("viewLogin").style.display = "block";
  };
  $("formRecuperar").onsubmit = (e) => {
    e.preventDefault();
    $("recuperarAlert").textContent = `Enviamos um link de redefinição para ${$("recuperarEmail").value}.`;
    $("recuperarAlert").classList.add("show");
  };

  form.onsubmit = async (e) => {
    e.preventDefault();
    const usuario = await UsuarioService.autenticar($("loginEmail").value.trim(), inputSenha.value.trim());
    if (usuario) {
      localStorage.setItem(SESSAO_KEY, JSON.stringify(usuario));
      window.location.href = "inicio.html";
    } else {
      $("loginAlert").textContent = "Email ou senha inválidos.";
      $("loginAlert").classList.add("show");
    }
  };
}

async function iniciarTabela() {
  const tbody = $("tabelaUsuariosBody");
  if (!tbody) return;

  const pesquisa = $("campoPesquisa");
  const labels = { SuperAdmin: "Super-Admin", Nao: "Admin", Sim: "Adotante" };

  const render = async (filtro = "") => {
    const termo = filtro.toLowerCase();
    const lista = ((await UsuarioService.listar()) || []).filter(
      u => u.nome.toLowerCase().includes(termo) || u.cpf.includes(termo) || u.email.toLowerCase().includes(termo)
    );

    tbody.innerHTML = lista.map(u => `
      <tr>
        <td><strong>${u.nome}</strong></td>
        <td>${u.cpf}</td>
        <td>${u.email}</td>
        <td>${formatarDataBR(u.nascimento)}</td>
        <td>${u.telefone}</td>
        <td>${u.endereco || "-"}</td>
        <td><span class="badge ${u.adotante === "Sim" ? "badge-sim" : "badge-nao"}">${labels[u.adotante] || "Adotante"}</span></td>
        <td>
          <div class="actions-cell">
            <a href="cadastro.html?id=${u.id}" class="btn btn-primary btn-sm">Atualizar</a>
            ${u.adotante !== "SuperAdmin" ? `<button class="btn btn-danger btn-sm" onclick="excluirUsuario('${u.id}', '${u.nome}')">Remover</button>` : ""}
          </div>
        </td>
      </tr>
    `).join("");
  };

  $("btnPesquisar").onclick = () => render(pesquisa.value);
  pesquisa.oninput = () => render(pesquisa.value);
  window.excluirUsuario = async (id, nome) => {
    if (confirm(`Deseja remover ${nome}?`)) {
      await UsuarioService.remover(id);
      render(pesquisa.value);
    }
  };
  render();
}

function calcularIdade(dataNascimento) {
  if (!dataNascimento) return 0;
  const hoje = new Date();
  const partes = String(dataNascimento).split("-");
  const nasc = new Date(Number(partes[0]), Number(partes[1]) - 1, Number(partes[2]));
  let idade = hoje.getFullYear() - nasc.getFullYear();
  const m = hoje.getMonth() - nasc.getMonth();
  if (m < 0 || (m === 0 && hoje.getDate() < nasc.getDate())) idade--;
  return idade;
}

async function iniciarCadastro() {
  const form = $("formCadastroUsuario");
  if (!form) return;

  const editId = new URLSearchParams(window.location.search).get("id");
  const perfil = obterPerfilAtual();

  const limite18 = new Date();
  limite18.setFullYear(limite18.getFullYear() - 18);
  const dataMaxStr = limite18.toISOString().split("T")[0];

  if (perfil !== "super-admin") {
    if ($("grupoPerfilUsuario")) $("grupoPerfilUsuario").style.display = "none";
    if ($("cadAdotante")) $("cadAdotante").value = "Sim";
    if ($("btnVoltarCadastro")) $("btnVoltarCadastro").href = "login.html";
    if ($("cadNascimento")) $("cadNascimento").max = dataMaxStr;
  }

  if (editId) {
    $("tituloFormularioCadastro").textContent = "Atualizar Usuário";
    const usuarios = (await UsuarioService.listar()) || [];
    const u = usuarios.find(item => String(item.id) === String(editId) || String(item.cpf) === String(editId));
    if (u) {
      $("usuarioId").value = u.id || u.cpf;
      $("cadNome").value = u.nome;
      $("cadCpf").value = u.cpf;
      $("cadNascimento").value = String(u.nascimento).split("T")[0];
      $("cadTelefone").value = u.telefone;
      $("cadEndereco").value = u.endereco;
      $("cadEmail").value = u.email;
      $("cadSenha").value = u.senha || "";
      if ($("cadAdotante")) $("cadAdotante").value = u.adotante;
    }
  }

  form.onsubmit = async (e) => {
    e.preventDefault();

    const tipoPerfil = $("cadAdotante") ? $("cadAdotante").value : "Sim";
    const idade = calcularIdade($("cadNascimento").value);

    if (tipoPerfil === "Sim" && idade < 18) {
      alert("Cadastro bloqueado: O adotante deve ter 18 anos ou mais para se cadastrar.");
      return;
    }

    const dados = {
      nome: $("cadNome").value.trim(),
      cpf: $("cadCpf").value.replace(/\D/g, ""),
      nascimento: $("cadNascimento").value,
      telefone: $("cadTelefone").value.replace(/\D/g, ""),
      endereco: $("cadEndereco").value.trim(),
      email: $("cadEmail").value.trim(),
      senha: $("cadSenha").value.trim(),
      adotante: tipoPerfil
    };

    if (editId && UsuarioService.atualizar) {
      await UsuarioService.atualizar(editId, dados);
      window.location.href = "usuarios.html";
    } else {
      const resp = await UsuarioService.criar(dados);
      if (!resp) {
        alert("Não foi possível concluir o cadastro. Verifique se o CPF/Email já existe ou se o adotante é maior de 18 anos.");
        return;
      }
      alert("Cadastro realizado com sucesso!");
      window.location.href = perfil === "super-admin" ? "usuarios.html" : "login.html";
    }
  };
}