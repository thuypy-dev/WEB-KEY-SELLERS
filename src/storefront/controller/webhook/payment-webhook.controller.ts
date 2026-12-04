import { Body, Controller, Headers, HttpCode, Post } from '@nestjs/common';
import { PaymentWebhookService } from '../../services/webhook/payment-webhook.service';

@Controller('webhooks')
export class PaymentWebhookController {
  constructor(private readonly webhookService: PaymentWebhookService) {}

  @Post('payment')
  @HttpCode(200)
  async handlePaymentWebhook(
    @Body() payload: Record<string, any>,
    @Headers() headers: Record<string, string | string[] | undefined>,
  ) {
    return await this.webhookService.handlePaymentWebhook(payload, headers);
  }
}
