const express = require('express');
const { PrismaClient } = require('@prisma/client');
const path = require('path');

const prisma = new PrismaClient();
const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Configurações do Pet Shop / Barbearia
const HORARIOS_SEMANA = ['08:00', '09:30', '11:00', '13:30', '15:00', '16:30', '18:00'];
const HORARIOS_SABADO = ['08:00', '09:30', '11:00']; // Fecha às 12:00

// Rota para buscar horários disponíveis
app.get('/horarios-disponiveis', async (req, res) => {
    const { data } = req.query; // Formato esperado: YYYY-MM-DD
    if (!data) return res.status(400).json({ error: "Data não fornecida" });

    const dataSelecionada = new Date(data + 'T00:00:00');
    const diaSemana = dataSelecionada.getDay(); // 0 = Domingo, 6 = Sábado
    
    // 1. Regra de Dia Útil / Fim de Semana
    let horariosBase = [];
    if (diaSemana === 0) return res.json([]); // Domingo fechado
    if (diaSemana === 6) {
        horariosBase = [...HORARIOS_SABADO];
    } else {
        horariosBase = [...HORARIOS_SEMANA];
    }

    // 2. FILTRO DE TEMPO REAL (Evita agendar no passado)
    const agora = new Date();
    const hojeData = agora.toISOString().split('T')[0];

    if (data === hojeData) {
        const horaAtual = agora.getHours();
        const minutoAtual = agora.getMinutes();

        horariosBase = horariosBase.filter(h => {
            const [hora, minuto] = h.split(':').map(Number);
            // Dá uma margem de 15 minutos de antecedência
            if (hora > horaAtual) return true;
            if (hora === horaAtual && minuto > (minutoAtual + 15)) return true;
            return false;
        });
    }

    // 3. Cruzamento com Banco de Dados (Evita duplicados)
    try {
        const agendamentosOcupados = await prisma.agendamento.findMany({
            where: { data: data },
            select: { horario: true }
        });

        const ocupados = agendamentosOcupados.map(a => a.horario);
        const disponiveis = horariosBase.filter(h => !ocupados.includes(h));

        res.json(disponiveis);
    } catch (error) {
        res.status(500).json({ error: "Erro ao buscar no banco" });
    }
});

// Rota para salvar agendamento
app.post('/agendar', async (req, res) => {
    const { nomePet, servico, data, horario, clienteNome } = req.body;

    try {
        // Validação final de segurança: checar se alguém pegou o horário enquanto ele preenchia
        const conflito = await prisma.agendamento.findFirst({
            where: { data, horario }
        });

        if (conflito) {
            return res.status(400).json({ error: "Este horário acabou de ser preenchido!" });
        }

        const novo = await prisma.agendamento.create({
            data: { nomePet, servico, data, horario, clienteNome }
        });
        res.json(novo);
    } catch (error) {
        res.status(500).json({ error: "Erro ao salvar agendamento" });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
});