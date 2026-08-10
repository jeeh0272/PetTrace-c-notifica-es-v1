import { supabase } from "./supabase-config.js";

let membrosAdicionados = [];

const inputBusca = document.getElementById("inputBuscaMembro");
const btnBuscar = document.getElementById("btnBuscarMembro");
const containerResultado = document.getElementById("resultadoBusca");
const containerSelecionados = document.getElementById("listaSelecionados");
const btnFinalizar = document.getElementById("btnFinalizarGrupo");

// 1. Buscar usuário
btnBuscar?.addEventListener("click", async () => {
    const username = inputBusca.value.trim().replace("@", "");
    if (!username) return;

    const { data: perfil, error } = await supabase
        .from("profiles")
        .select("id, nome, username, foto")
        .eq("username", username)
        .single();

    if (error || !perfil) {
        containerResultado.innerHTML = `<p style="color: #e53935; font-size: 0.85rem;">Usuário não encontrado.</p>`;
        return;
    }

    // Exibe o card com o botão de +
    containerResultado.innerHTML = `
        <div style="display: flex; align-items: center; justify-content: space-between; background: #fff; padding: 10px 14px; border-radius: 14px; border: 1px solid #eee;">
            <div style="display: flex; align-items: center; gap: 10px;">
                <img src="${perfil.foto || 'https://urysciyjkceriadtjomn.supabase.co/storage/v1/object/public/foto%20perfil/Starter%20pfp.jpg'}" style="width: 36px; height: 36px; border-radius: 50%;">
                <div>
                    <strong style="display: block; font-size: 0.9rem;">${perfil.nome}</strong>
                    <small style="color: #777;">@${perfil.username}</small>
                </div>
            </div>
            <button id="btnAddMembro" style="background: var(--rosa-accent); color: #fff; border: none; width: 32px; height: 32px; border-radius: 50%; font-size: 1.2rem; cursor: pointer; display: flex; align-items: center; justify-content: center;">+</button>
        </div>
    `;

    document.getElementById("btnAddMembro")?.addEventListener("click", () => {
        if (!membrosAdicionados.some(m => m.id === perfil.id)) {
            membrosAdicionados.push(perfil);
            atualizarListaSelecionados();
        }
        containerResultado.innerHTML = "";
        inputBusca.value = "";
    });
});

// 2. Renderizar lista de selecionados
function atualizarListaSelecionados() {
    containerSelecionados.innerHTML = "";
    membrosAdicionados.forEach(membro => {
        containerSelecionados.innerHTML += `
            <div style="display: flex; align-items: center; justify-content: space-between; background: #f5f5f5; padding: 8px 12px; border-radius: 10px;">
                <span style="font-size: 0.88rem; font-weight: 500;">${membro.nome} (@${membro.username})</span>
                <button onclick="removerMembro('${membro.id}')" style="background: none; border: none; color: #e53935; cursor: pointer;">
                    <i class="ph ph-trash"></i>
                </button>
            </div>
        `;
    });
}

window.removerMembro = (id) => {
    membrosAdicionados = membrosAdicionados.filter(m => m.id !== id);
    atualizarListaSelecionados();
};

// 3. Salvar grupo no Supabase
btnFinalizar?.addEventListener("click", async () => {
    const nome = document.getElementById("nomeGrupo").value.trim();
    if (!nome) return alert("Digite o nome do grupo!");
    if (membrosAdicionados.length === 0) return alert("Adicione pelo menos um participante!");

    const { data: userData } = await supabase.auth.getUser();
    const meuId = userData.user.id;

    // Criar a conversa
    const { data: conversa, error: errConversa } = await supabase
        .from("conversas")
        .insert({ is_grupo: true, nome_grupo: nome })
        .select()
        .single();

    if (errConversa) return alert("Erro ao criar grupo.");

    // Monta a lista de participantes (você + adicionados)
    const participantes = [
        { conversa_id: conversa.id, usuario_id: meuId },
        ...membrosAdicionados.map(m => ({ conversa_id: conversa.id, usuario_id: m.id }))
    ];

    await supabase.from("participantes_conversa").insert(participantes);
    window.location.href = `conversa.html?id=${conversa.id}`;
});