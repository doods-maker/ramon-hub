class Captain::Conversation::ResponseSchedulerService
  MAX_ATTACHMENT_WAIT_SECONDS = 4

  def initialize(message:)
    @message = message
    @conversation = message.conversation
    @assistant = Captain::AssistenteDaConversa.para(@conversation) # ramon: o da etapa do lead, senão o da caixa
  end

  def perform
    wait_time = attachment_wait_time
    return Captain::Conversation::ResponseBuilderJob.perform_later(*job_args) if wait_time.zero?

    Captain::Conversation::ResponseBuilderJob.set(wait: wait_time).perform_later(*job_args)
  end

  private

  def job_args
    [@conversation, @assistant, @message.id]
  end

  def attachment_wait_time
    attachment_count = recent_attachment_count
    return 0.seconds if attachment_count.zero?

    base_wait = 4.seconds # FORK(ramon): 1 no oficial; áudio e foto de documento demoram mais para subir
    additional_wait = [attachment_count, MAX_ATTACHMENT_WAIT_SECONDS].min.seconds
    base_wait + additional_wait
  end

  def recent_attachment_count
    maximum_wait = (MAX_ATTACHMENT_WAIT_SECONDS + 1).seconds

    @conversation.messages.incoming
                 .joins(:attachments)
                 .where(attachments: { created_at: maximum_wait.ago.. })
                 .count
  end
end
