const express = require('express');
const path = require('path');
const { PrismaClient } = require('@prisma/client');

const app = express();
const prisma = new PrismaClient();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function calcularDuracao(servico) {
    if (servico === "Banho") return 60;
    if (servico === "Tosa") return 90;
    if (servico === "Combo") return 120;
    return 60;
}

app.get('/api/horarios-livres', async (req, res) => {
    try {
        const { data, servico } = req.query;
        if (!data || !servico) return res.json([]);
        const duracaoNecessaria = calcularDuracao(servico);
        const dataInicioDia = new Date(`${data}T00:00:00.000Z`);
        const dataFimDia = new Date(`${data}T23:59:59.999Z`);
        const diaSemana = dataInicioDia.getUTCDay();
        if (diaSemana === 0) return res.json([]); 

        const turnos = [];
        turnos.push({ inicio: 8 * 60, fim: 12 * 60 }); 
        if (diaSemana >= 1 && diaSemana <= 5) {
            turnos.push({ inicio: 13 * 60 + 30, fim: 18 * 60 + 30 }); 
        }

        const ocupados = await prisma.agendamento.findMany({
            where: { data: { gte: dataInicioDia, lte: dataFimDia } }
        });

        const disponiveis = [];
        turnos.forEach(turno => {
            for (let tempo = turno.inicio; tempo + duracaoNecessaria <= turno.fim; tempo += 15) {
                let conflito = false;
                const fimTeste = tempo + duracaoNecessaria;
                for (const agend of ocupados) {
                    const [ah, am] = agend.hora.split(':').map(Number);
                    const aInicio = ah * 60 + am;
                    const aFim = aInicio + Number(agend.duracao);
                    if (tempo < aFim && fimTeste > aInicio) {
                        conflito = true;
                        break;
                    }
                }
                if (!conflito) {
                    const h = Math.floor(tempo / 60).toString().padStart(2, '0');
                    const m = (tempo % 60).toString().padStart(2, '0');
                    disponiveis.push(`${h}:${m}`);
                }
            }
        });
        res.json(disponiveis);
    } catch (e) { res.status(500).json([]); }
});

app.post('/api/agendar', async (req, res) => {
    try {
        const { cliente, contato, pet, servico, data, hora } = req.body;
        const duracao = calcularDuracao(servico);
        const dataParaSalvar = new Date(`${data}T12:00:00.000Z`);
        await prisma.agendamento.create({
            data: { cliente, contato, pet, porte: "Padrao", servico, duracao, data: dataParaSalvar, hora, status: "pendente" }
        });
        res.json({ success: true });
    } catch (e) { res.status(500).json({ success: false }); }
});

app.post('/api/login', (req, res) => {
    const { user, pass, tipo } = req.body;
    if (user?.toLowerCase() === "admin" && pass === "123") res.json({ success: true, redirect: `/${tipo}.html` });
    else res.status(401).json({ success: false });
});

app.get('/api/agendamentos', async (req, res) => {
    const lista = await prisma.agendamento.findMany({ orderBy: [{ status: 'desc' }, { data: 'asc' }, { hora: 'asc' }] });
    res.json(lista);
});

app.put('/api/agendamentos/:id/finalizar', async (req, res) => {
    await prisma.agendamento.update({ where: { id: parseInt(req.params.id) }, data: { status: "finalizado" } });
    res.json({ success: true });
});

app.delete('/api/agendamentos/:id', async (req, res) => {
    await prisma.agendamento.delete({ where: { id: parseInt(req.params.id) } });
    res.json({ success: true });
});

// AJUSTE PARA O RAILWAY:
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Servidor Online na porta ${PORT}`));