import { Controller, Get, Param } from '@nestjs/common';
import { ticketIdParamsSchema, type ActivityEntryResponse } from '@support-desk/shared';
import { toActivityEntryResponse } from '../../../common/activity-entry-response.mapper.js';
import { SignedInUser } from '../../../common/current-user.decorator.js';
import type { CurrentUser } from '../../../common/domain/current-user.js';
import { ZodValidationPipe } from '../../../common/zod-validation.pipe.js';
import { ListTicketActivityUseCase } from '../application/list-ticket-activity.use-case.js';

@Controller('tickets/:ticketId/activity')
export class ActivityController {
  constructor(private readonly listTicketActivityUseCase: ListTicketActivityUseCase) {}

  @Get()
  async listTicketActivity(
    @Param(new ZodValidationPipe(ticketIdParamsSchema)) { ticketId }: { ticketId: string },
    @SignedInUser() currentUser: CurrentUser,
  ): Promise<ActivityEntryResponse[]> {
    const entries = await this.listTicketActivityUseCase.execute(ticketId, currentUser);
    return entries.map(toActivityEntryResponse);
  }
}
