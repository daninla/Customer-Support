import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  assignTicketRequestSchema,
  changeTicketStatusRequestSchema,
  createTicketRequestSchema,
  listTicketsQuerySchema,
  ticketIdParamsSchema,
  updateTicketRequestSchema,
  type AssignTicketRequest,
  type ChangeTicketStatusRequest,
  type CreateTicketRequest,
  type ListTicketsQuery,
  type TicketPageResponse,
  type TicketResponse,
  type UpdateTicketRequest,
} from '@support-desk/shared';
import { SignedInUser } from '../../../common/current-user.decorator.js';
import type { CurrentUser } from '../../../common/domain/current-user.js';
import { AllowRoles } from '../../../common/roles.decorator.js';
import { ZodValidationPipe } from '../../../common/zod-validation.pipe.js';
import { AssignTicketUseCase } from '../application/assign-ticket.use-case.js';
import { ChangeTicketStatusUseCase } from '../application/change-ticket-status.use-case.js';
import { CreateTicketUseCase } from '../application/create-ticket.use-case.js';
import { DeleteTicketUseCase } from '../application/delete-ticket.use-case.js';
import { GetTicketUseCase } from '../application/get-ticket.use-case.js';
import { ListTicketsUseCase } from '../application/list-tickets.use-case.js';
import { UpdateTicketDetailsUseCase } from '../application/update-ticket-details.use-case.js';
import { TicketChangedMeanwhileError } from '../domain/ticket.errors.js';
import { toTicketListItemResponse, toTicketResponse } from './ticket-response.mapper.js';

interface TicketIdParams {
  ticketId: string;
}

const ticketIdParams = new ZodValidationPipe(ticketIdParamsSchema);

@Controller('tickets')
export class TicketsController {
  constructor(
    private readonly listTicketsUseCase: ListTicketsUseCase,
    private readonly getTicketUseCase: GetTicketUseCase,
    private readonly createTicketUseCase: CreateTicketUseCase,
    private readonly updateTicketDetailsUseCase: UpdateTicketDetailsUseCase,
    private readonly changeTicketStatusUseCase: ChangeTicketStatusUseCase,
    private readonly assignTicketUseCase: AssignTicketUseCase,
    private readonly deleteTicketUseCase: DeleteTicketUseCase,
  ) {}

  @Get()
  async listTickets(
    @Query(new ZodValidationPipe(listTicketsQuerySchema)) query: ListTicketsQuery,
    @SignedInUser() currentUser: CurrentUser,
  ): Promise<TicketPageResponse> {
    const { tickets, totalCount } = await this.listTicketsUseCase.execute(query);
    return {
      items: tickets.map((ticket) => toTicketListItemResponse(ticket, currentUser)),
      page: query.page,
      pageSize: query.pageSize,
      totalItems: totalCount,
      totalPages: Math.ceil(totalCount / query.pageSize),
    };
  }

  @Get(':ticketId')
  async getTicket(
    @Param(ticketIdParams) { ticketId }: TicketIdParams,
    @SignedInUser() currentUser: CurrentUser,
  ): Promise<TicketResponse> {
    const ticket = await this.getTicketUseCase.execute(ticketId);
    return toTicketResponse(ticket, currentUser);
  }

  @Post()
  async createTicket(
    @Body(new ZodValidationPipe(createTicketRequestSchema)) request: CreateTicketRequest,
    @SignedInUser() currentUser: CurrentUser,
  ): Promise<TicketResponse> {
    const { assigneeId: requestedAssigneeId, ...details } = request;
    const ticket = await this.createTicketUseCase.execute({
      details,
      requestedAssigneeId,
      currentUser,
    });
    return toTicketResponse(ticket, currentUser);
  }

  @Patch(':ticketId')
  async updateTicketDetails(
    @Param(ticketIdParams) { ticketId }: TicketIdParams,
    @Body(new ZodValidationPipe(updateTicketRequestSchema)) requestedDetails: UpdateTicketRequest,
    @SignedInUser() currentUser: CurrentUser,
  ): Promise<TicketResponse> {
    const ticket = await this.updateTicketDetailsUseCase.execute({
      ticketId,
      requestedDetails,
      changedBy: currentUser,
    });
    return toTicketResponse(ticket, currentUser);
  }

  @Patch(':ticketId/status')
  async changeTicketStatus(
    @Param(ticketIdParams) { ticketId }: TicketIdParams,
    @Body(new ZodValidationPipe(changeTicketStatusRequestSchema))
    { status, expectedCurrentStatus }: ChangeTicketStatusRequest,
    @SignedInUser() currentUser: CurrentUser,
  ): Promise<TicketResponse> {
    try {
      const ticket = await this.changeTicketStatusUseCase.execute({
        ticketId,
        requestedStatus: status,
        expectedCurrentStatus,
        currentUser,
      });
      return toTicketResponse(ticket, currentUser);
    } catch (error) {
      if (!(error instanceof TicketChangedMeanwhileError)) throw error;
      // The client gets the fresh ticket in the same shape as everywhere else.
      throw new TicketChangedMeanwhileError(
        error.currentTicket,
        toTicketResponse(error.currentTicket, currentUser),
      );
    }
  }

  @AllowRoles('ADMIN')
  @Patch(':ticketId/assignee')
  async assignTicket(
    @Param(ticketIdParams) { ticketId }: TicketIdParams,
    @Body(new ZodValidationPipe(assignTicketRequestSchema)) { assigneeId }: AssignTicketRequest,
    @SignedInUser() currentUser: CurrentUser,
  ): Promise<TicketResponse> {
    const ticket = await this.assignTicketUseCase.execute({ ticketId, assigneeId, currentUser });
    return toTicketResponse(ticket, currentUser);
  }

  @AllowRoles('ADMIN')
  @Delete(':ticketId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteTicket(
    @Param(ticketIdParams) { ticketId }: TicketIdParams,
    @SignedInUser() currentUser: CurrentUser,
  ): Promise<void> {
    await this.deleteTicketUseCase.execute(ticketId, currentUser);
  }
}
