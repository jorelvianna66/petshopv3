const { PrismaClient } = require('@prisma/client');
const readline = require('readline');
const prisma = new PrismaClient();

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const question = (query) => new Promise((resolve) => rl.question(query, resolve));

async function main() {
  console.log('--- 🛡️ NOVO AGENDAMENTO BLINDADO ---');
  
  try {
    const nomeDono = await question('👤 Nome do Dono: ');
    const nomePet = await question('🐶 Nome do Pet: ');
    const servico = await question('✂️ Serviço: ');
    
    console.log('\n--- 📅 ESCOLHA O HORÁRIO ---');
    const dataInput = await question('📅 Data (DD/MM/AAAA): ');
    const horaInput = await question('⏰ Hora (HH:MM): ');

    const [dia, mes, ano] = dataInput.split('/');
    const [hora, minuto] = horaInput.split(':');
    const dataDesejada = new Date(ano, mes - 1, dia, hora, minuto);

    // --- A BLINDAGEM COMEÇA AQUI ---
    // Procuramos se já existe algum agendamento EXATAMENTE nesse horário
    const conflito = await prisma.booking.findFirst({
      where: { 
        date: dataDesejada,
        status: 'Agendado' // Só conta conflito se o outro não foi cancelado/concluído
      }
    });

    if (conflito) {
      console.log('\n❌ ERRO DE AGENDA: Esse horário já está ocupado por outro pet!');
      console.log('Por favor, escolha outro horário ou verifique a agenda.');
      return; // Para o código aqui e não salva no banco!
    }
    // --- FIM DA BLINDAGEM ---

    const dono = await prisma.client.create({
      data: { name: nomeDono, phone: '55992897429' }
    });

    const pet = await prisma.pet.create({
      data: { name: nomePet, species: 'Canino/Felino', ownerId: dono.id }
    });

    await prisma.booking.create({
      data: {
        date: dataDesejada,
        service: servico,
        petId: pet.id
      }
    });

    console.log(`\n✅ SUCESSO! Horário reservado para ${pet.name}.`);
    
  } catch (err) {
    console.error("\n❌ Erro no cadastro:", err.message);
  } finally {
    rl.close();
    await prisma.$disconnect();
  }
}

main();