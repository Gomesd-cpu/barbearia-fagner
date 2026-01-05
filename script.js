const CONFIG = { horaInicio: 8, horaFechamento: 19, almocoInicio: 12, almocoFim: 13, intervaloMinutos: 30 };
const SERVICOS = { "corte": 35, "barba": 20, "sobrancelha": 7, "acabamento": 15, "luzes": 50, "alisamento": 20, "pintura": 20, "nevou": 150 };
const PRODUTOS = { "nenhum": 0, "gel": 15, "pomada": 20 };

const ADMIN_EMAIL = "fagner@admin.com";
const ADMIN_SENHA = "123";

let usuarios = JSON.parse(localStorage.getItem('barbearia_users')) || [];
let atendimentos = JSON.parse(localStorage.getItem('barbearia_fagner_dados')) || [];
let usuarioLogado = null;

window.onload = function() {
    gerarListaServicos();
    popularSelect('produto', PRODUTOS);
    gerarHorarios();
    verificarSessao();
    if(document.getElementById('data-agendamento')) document.getElementById('data-agendamento').setAttribute('min', new Date().toISOString().split('T')[0]);
};

function toggleAuth() {
    document.getElementById('login-box').classList.toggle('hidden');
    document.getElementById('register-box').classList.toggle('hidden');
}

function registrar() {
    const nome = document.getElementById('reg-nome').value;
    const tel = document.getElementById('reg-tel').value;
    const email = document.getElementById('reg-email').value.toLowerCase().trim();
    const senha = document.getElementById('reg-senha').value;
    if(!nome || !tel || !email || !senha) return alert("Preencha tudo!");
    usuarios.push({ nome, tel, email, senha, role: 'cliente' });
    localStorage.setItem('barbearia_users', JSON.stringify(usuarios));
    alert("Conta criada!");
    toggleAuth();
}

function login() {
    const email = document.getElementById('login-email').value.toLowerCase().trim();
    const senha = document.getElementById('login-senha').value.trim();
    if (email === ADMIN_EMAIL && senha === ADMIN_SENHA) {
        usuarioLogado = { nome: "Fagner (Admin)", role: "admin" };
    } else {
        const user = usuarios.find(u => u.email === email && u.senha === senha);
        if (user) usuarioLogado = user;
        else return alert("Dados incorretos!");
    }
    sessionStorage.setItem('sessao_user', JSON.stringify(usuarioLogado));
    verificarSessao();
}

function verificarSessao() {
    const sessao = sessionStorage.getItem('sessao_user');
    if (sessao) {
        usuarioLogado = JSON.parse(sessao);
        document.getElementById('auth-screen').classList.add('hidden');
        document.getElementById('main-content').classList.remove('hidden');
        document.getElementById('nav-sistema').classList.remove('hidden');
        document.getElementById('user-nome').innerText = usuarioLogado.nome;
        document.getElementById('section-caixa').classList.toggle('hidden', usuarioLogado.role !== 'admin');
        document.getElementById('section-meus-agendamentos').classList.toggle('hidden', usuarioLogado.role === 'admin');
        renderizarLista();
    }
}

function logout() { sessionStorage.removeItem('sessao_user'); location.reload(); }

function gerarListaServicos() {
    const c = document.getElementById('servicos-lista');
    if(!c) return;
    for (let s in SERVICOS) c.innerHTML += `<label class="servico-item"><input type="checkbox" name="servico" value="${s}" data-preco="${SERVICOS[s]}"> ${s.toUpperCase()}</label>`;
}

function gerarHorarios() {
    const s = document.getElementById('horario');
    if(!s) return;
    for (let h = CONFIG.horaInicio; h < CONFIG.horaFechamento; h++) {
        for (let m = 0; m < 60; m += CONFIG.intervaloMinutos) {
            if (h >= CONFIG.almocoInicio && h < CONFIG.almocoFim) continue;
            let t = `${h.toString().padStart(2,'0')}:${m.toString().padStart(2,'0')}`;
            s.innerHTML += `<option value="${t}">${t}</option>`;
        }
    }
}

function popularSelect(id, obj) {
    const s = document.getElementById(id);
    if(!s) return;
    for (let k in obj) s.innerHTML += `<option value="${k}">${k.toUpperCase()}</option>`;
}

document.getElementById('agendamento-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const dataVal = document.getElementById('data-agendamento').value;
    const checks = document.querySelectorAll('input[name="servico"]:checked');
    if (checks.length === 0) return alert("Escolha um serviço!");

    let servs = [], totalS = 0;
    checks.forEach(c => { servs.push(c.value); totalS += parseFloat(c.dataset.preco); });
    
    const atendimento = {
        id: Date.now(),
        clienteNome: usuarioLogado.nome,
        clienteTel: usuarioLogado.tel,
        clienteEmail: usuarioLogado.email,
        data: dataVal,
        horario: document.getElementById('horario').value,
        servicos: servs.join(', '),
        total: totalS + PRODUTOS[document.getElementById('produto').value]
    };

    atendimentos.push(atendimento);
    localStorage.setItem('barbearia_fagner_dados', JSON.stringify(atendimentos));
    renderizarLista();
    alert("Agendamento Confirmado! Fagner entrará em contato.");
});

function renderizarLista() {
    const lAdmin = document.getElementById('lista-admin');
    const lCliente = document.getElementById('lista-cliente');
    if (lAdmin) lAdmin.innerHTML = "";
    if (lCliente) lCliente.innerHTML = "";
    let soma = 0;

    atendimentos.forEach(item => {
        const dataBr = item.data.split('-').reverse().slice(0,2).join('/');
        
        // Link para o Fagner clicar e já enviar a confirmação para o cliente
        const linkWhats = `https://wa.me/${item.clienteTel}?text=Olá ${item.clienteNome}, aqui é o Fagner! Seu agendamento para o dia ${dataBr} às ${item.horario} foi confirmado. ✂️`;

        const html = `<li>
            <div><strong>${dataBr} - ${item.horario}</strong> | ${item.clienteNome}<br><small>${item.servicos}</small></div>
            <div style="display:flex; gap:10px; align-items:center">
                ${usuarioLogado.role === 'admin' ? `<a href="${linkWhats}" target="_blank" style="background: #2ecc71; color: white; padding: 5px; border-radius: 5px; font-size: 10px">Enviar Zap</a>` : ''}
                <strong>R$ ${item.total.toFixed(2)}</strong>
                <button onclick="excluir(${item.id})" class="btn-cancelar">X</button>
            </div>
        </li>`;

        if (usuarioLogado.role === 'admin') { lAdmin.innerHTML += html; soma += item.total; }
        else if (item.clienteEmail === usuarioLogado.email) { lCliente.innerHTML += html; }
    });
    if(document.getElementById('total-valor')) document.getElementById('total-valor').innerText = `R$ ${soma.toFixed(2)}`;
}

function excluir(id) {
    if(confirm("Cancelar?")) {
        atendimentos = atendimentos.filter(a => a.id !== id);
        localStorage.setItem('barbearia_fagner_dados', JSON.stringify(atendimentos));
        renderizarLista();
    }
}

function limparFluxo() { if(confirm("Zerar?")) { atendimentos = []; localStorage.setItem('barbearia_fagner_dados', "[]"); renderizarLista(); } }