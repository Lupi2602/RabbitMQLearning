require('dotenv').config();
const amqp = require('amqplib');

const {
  RABBITMQ_HOST,
  RABBITMQ_PORT,
  RABBITMQ_USERNAME,
  RABBITMQ_PASSWORD,
  RABBITMQ_QUEUE,
} = process.env;

const RABBITMQ_URL = `amqp://${RABBITMQ_USERNAME}:${RABBITMQ_PASSWORD}@${RABBITMQ_HOST}:${RABBITMQ_PORT}`;

// Ambil pesan dari argumen command line, default jika tidak ada
const message = process.argv[2] || 'Hello dari Producer!';

async function sendMessage(msg) {
  let connection;
  try {
    console.log(`[Producer] Menghubungkan ke RabbitMQ di ${RABBITMQ_HOST}:${RABBITMQ_PORT}...`);
    connection = await amqp.connect(RABBITMQ_URL);
    const channel = await connection.createChannel();

    // Pastikan queue ada, jika belum akan dibuat otomatis
    await channel.assertQueue(RABBITMQ_QUEUE, {
      durable: true, // queue tetap ada meski RabbitMQ restart
    });

    const msgBuffer = Buffer.from(JSON.stringify({
      message: msg,
      timestamp: new Date().toISOString(),
      sender: 'producer.js',
    }));

    channel.sendToQueue(RABBITMQ_QUEUE, msgBuffer, {
      persistent: true, // pesan tetap ada meski RabbitMQ restart
    });

    console.log(`[Producer] ✅ Pesan terkirim ke queue "${RABBITMQ_QUEUE}":`);
    console.log(`           "${msg}"`);

    // Tutup koneksi setelah pesan terkirim
    setTimeout(() => {
      connection.close();
      process.exit(0);
    }, 500);

  } catch (error) {
    console.error('[Producer] ❌ Error:', error.message);
    if (connection) await connection.close();
    process.exit(1);
  }
}

sendMessage(message);
