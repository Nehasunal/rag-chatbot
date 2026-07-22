import { DeleteMessageCommand, ReceiveMessageCommand, SQSClient, SendMessageCommand } from "@aws-sdk/client-sqs";

export const sqs = new SQSClient({
  region: process.env.AWS_REGION!,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

export async function sendToQueue(data: any) {
  await sqs.send(
    new SendMessageCommand({
      QueueUrl: process.env.SQS_QUEUE_URL!,
      MessageBody: JSON.stringify(data),
    })
  );
}

export async function receiveMessages() {
  return sqs.send(
    new ReceiveMessageCommand({
      QueueUrl: process.env.SQS_QUEUE_URL!,
      MaxNumberOfMessages: 1,
      WaitTimeSeconds: 20, // long polling
    })
  );
}

export async function deleteMessage(receiptHandle: string) {
  return sqs.send(
    new DeleteMessageCommand({
      QueueUrl: process.env.SQS_QUEUE_URL!,
      ReceiptHandle: receiptHandle,
    })
  );
}