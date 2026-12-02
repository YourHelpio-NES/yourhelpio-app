import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { learningApi, type ChatMessage } from '../../api/learning/learning.api';
import { useEnrolledCourses } from '../../assets/shared/hooks/useEnrolledCourses';
import { useAuthStore } from '../../store/auth.store';
import { getErrorMessage } from '../../assets/shared/utils/getErrorMessage';
import { CardTitle, SmallText, TextBody } from '../../assets/styles/typography';
import { BasicBlock } from '../../components/blocks';
import { Button } from '../../components/button';
import { MarkdownRenderer } from '../../components/markdown-renderer';
import AppLayout from '../../components/widgets/app/layout';
import { COLORS } from '../../assets/styles/colors';
import { Textarea } from '../../components/input';
import styled, { keyframes } from 'styled-components';
import { ChatPlusIcon } from '../../assets/images/icons/chat-plus-light';
import { Controller } from 'react-hook-form';
import { useFilterForm } from '../../assets/shared/hooks/validators/useFilterDropdown';
import { Select } from '../../components/dropdown';

export default function CourseChatPage() {
  const { courses, isLoading, error } = useEnrolledCourses();
  const [params, setParams] = useSearchParams();
  const id = useMemo(() => {
    const courseId = params.get('course');

    if (courseId) {
      return Number(courseId);
    }

    return courses.length ? courses[0].id : undefined;
  }, [params, courses]);

  const { form } = useFilterForm(id?.toString() ?? '');
  const {
    control,
    setValue,
    formState: { errors },
  } = form;
  const active = courses.find((course) => course.id === Number(params.get('course'))) ?? courses[0];

  useEffect(() => {
    if (id) {
      setValue('item', id.toString());
    }
  }, [id, setValue]);

  return (
    <AppLayout loadingState={isLoading}>
      <BasicBlock width="100%" className="align-items-start" $gap={16}>
        <CardTitle>AI-чат курсу</CardTitle>
        {error ? (
          <TextBody role="alert">Не вдалося завантажити курси.</TextBody>
        ) : active ? (
          <>
            <span className="w-100 d-flex align-items-center gap-3">
              <TextBody $medium>Курс:</TextBody>
              <Controller
                name="item"
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onChange={(val) => {
                      field.onChange(val);
                      field.onBlur();

                      setParams({ course: val });
                      return val;
                    }}
                    options={courses.map((item) => {
                      return {
                        label: item.title,
                        value: item.id.toString(),
                      };
                    })}
                    errorText={
                      courses.length === 0 ? 'Немає доступних елементів' : errors.item?.message
                    }
                  />
                )}
              />
            </span>
            <CourseChat key={active.id} courseId={active.id} />
          </>
        ) : (
          <TextBody>Приєднайтеся до курсу, щоб відкрити чат.</TextBody>
        )}
      </BasicBlock>
    </AppLayout>
  );
}

const ChatLayout = styled.div`
  display: grid;
  grid-template-columns: 240px minmax(0, 1fr);

  width: 100%;
  height: clamp(440px, 70dvh, 800px);
  min-width: 0;

  background: ${COLORS.background};
  border: 1px solid ${COLORS.boxShadow};
  border-radius: 16px;
  overflow: hidden;

  @media (max-width: 768px) {
    grid-template-columns: minmax(0, 1fr);
    height: auto;
  }
`;

const ChatSidebar = styled.aside`
  display: flex;
  flex-direction: column;
  gap: 16px;

  padding: 16px;
  min-width: 0;
  min-height: 0;

  background: ${COLORS.lighterBg};
  border-right: 1px solid ${COLORS.boxShadow};

  @media (max-width: 768px) {
    border-right: none;
    border-bottom: 1px solid ${COLORS.boxShadow};
  }
`;

const ChatHistoryList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;

  flex: 1;
  min-width: 0;
  min-height: 0;

  overflow-y: auto;
  scrollbar-width: thin;

  @media (max-width: 768px) {
    flex-direction: row;
    overflow-x: auto;
    overflow-y: hidden;
    padding-bottom: 4px;
  }
`;

const ChatHistoryItem = styled.button<{ $active: boolean }>`
  display: flex;
  align-items: center;
  gap: 8px;

  width: 100%;
  min-width: 0;
  flex-shrink: 0;
  padding: 12px;

  border: 1px solid ${COLORS.boxShadow};
  border-radius: 8px;

  cursor: pointer;
  text-align: left;
  color: ${COLORS.text};

  background: ${({ $active }) => ($active ? COLORS.background : 'transparent')};

  transition: background 0.2s ease;

  &:hover {
    background: ${COLORS.background};
  }

  &:focus-visible {
    outline: 2px solid ${COLORS.accent};
    outline-offset: -2px;
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  @media (max-width: 768px) {
    width: auto;
    max-width: 220px;
  }
`;

const ChatHistoryTitle = styled(TextBody)`
  min-width: 0;

  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  font-size: 13px;
`;

const ChatPagination = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;

  margin-top: auto;
`;

const ChatMain = styled.section`
  display: flex;
  flex-direction: column;

  min-width: 0;
  min-height: 0;

  @media (max-width: 768px) {
    height: clamp(440px, 70dvh, 700px);
  }
`;

const ChatHeader = styled.header`
  display: flex;
  flex-direction: column;
  gap: 4px;

  padding: 16px 24px;

  border-bottom: 1px solid ${COLORS.boxShadow};
  flex-shrink: 0;

  @media (max-width: 576px) {
    padding: 16px;
  }
`;

const ChatMessages = styled.div`
  display: flex;
  flex-direction: column;
  gap: 24px;

  flex: 1;
  min-width: 0;
  min-height: 0;

  overflow-y: auto;
  overflow-x: hidden;

  scrollbar-width: auto;
  scrollbar-color: auto;

  padding: 24px;

  &::-webkit-scrollbar {
    width: 8px;
    height: 8px;
  }

  &::-webkit-scrollbar-track {
    background-color: ${COLORS.background};
    border: 1px solid ${COLORS.boxShadow};
    border-radius: 100px;
  }

  &::-webkit-scrollbar-thumb {
    background-color: ${COLORS.boxShadow};
    border: 1px solid ${COLORS.primaryShadow};
    border-radius: 100px;
  }

  &::-webkit-scrollbar-thumb:hover {
    background-color: ${COLORS.secondary};
  }

  @media (max-width: 576px) {
    padding: 16px;
    gap: 20px;
  }
`;

const ChatMessageItem = styled.article<{ $isUser: boolean }>`
  display: flex;
  flex-direction: column;
  gap: 6px;

  align-self: ${({ $isUser }) => ($isUser ? 'flex-end' : 'flex-start')};

  width: ${({ $isUser }) => ($isUser ? 'fit-content' : '100%')};

  max-width: ${({ $isUser }) => ($isUser ? '80%' : '100%')};

  min-width: 0;

  @media (max-width: 576px) {
    max-width: ${({ $isUser }) => ($isUser ? '90%' : '100%')};
  }
`;

const ChatMessageAuthor = styled(SmallText)<{
  $isUser: boolean;
}>`
  align-self: ${({ $isUser }) => ($isUser ? 'flex-end' : 'flex-start')};

  opacity: 0.65;
  margin: 0;
`;

const ChatMessageContent = styled.div<{
  $isUser: boolean;
}>`
  min-width: 0;
  overflow-wrap: anywhere;
  line-height: 1.65;

  padding: ${({ $isUser }) => ($isUser ? '10px 16px' : '0')};

  background: ${({ $isUser }) => ($isUser ? COLORS.lighterBg : 'transparent')};

  border-radius: ${({ $isUser }) => ($isUser ? '16px 16px 4px 16px' : '0')};

  p {
    margin: 0 0 12px;
  }

  h1,
  h2,
  h3,
  h4 {
    margin: 18px 0 10px;
    font-weight: 600;
  }

  ul,
  ol {
    padding-left: 24px;
    margin: 12px 0;
  }

  li {
    margin-bottom: 6px;
  }

  blockquote {
    margin: 12px 0;
    padding: 8px 16px;

    border-left: 3px solid ${COLORS.accent};
    background: ${COLORS.lighterBg};
    border-radius: 0 8px 8px 0;
  }

  pre {
    max-width: 100%;
    overflow-x: auto;
    overflow-wrap: normal;
    white-space: pre;

    padding: 16px;
    border-radius: 8px;
    background: ${COLORS.lighterBg};
  }

  :not(pre) > code {
    padding: 2px 6px;
    border-radius: 4px;
    background: ${COLORS.lighterBg};
    font-size: 0.9em;
  }

  img {
    max-width: 100%;
    height: auto;
  }

  table {
    display: block;
    max-width: 100%;
    overflow-x: auto;
  }

  & > :first-child {
    margin-top: 0;
  }

  & > :last-child {
    margin-bottom: 0;
  }
`;

const UserMessageText = styled(TextBody)`
  white-space: pre-wrap;
  margin: 0;
`;

const ChatComposer = styled.form`
  display: flex;
  flex-direction: column;
  gap: 12px;

  padding: 16px 24px;

  background: ${COLORS.background};
  border-top: 1px solid ${COLORS.boxShadow};

  flex-shrink: 0;

  @media (max-width: 576px) {
    padding: 16px;
  }
`;

const ChatComposerFields = styled.fieldset`
  display: flex;
  flex-direction: column;
  gap: 4px;

  min-width: 0;
  width: 100%;

  padding: 0;
  margin: 0;
  border: none;
`;

const ChatComposerActions = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;

  width: 100%;
`;

const ChatDisclaimer = styled(SmallText)`
  text-align: center;
  opacity: 0.6;
  font-size: 0.7em;
`;

const ChatEmptyState = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;

  flex: 1;
  width: 100%;

  margin: auto;
  padding: 16px;

  text-align: center;
`;

const ChatError = styled.div`
  padding: 12px 16px;

  color: #b42318;
  background: rgba(180, 35, 24, 0.06);
  border-radius: 8px;

  overflow-wrap: anywhere;
`;

const typingAnimation = keyframes`
  0%, 60%, 100% {
    transform: translateY(0);
    opacity: 0.4;
  }

  30% {
    transform: translateY(-5px);
    opacity: 1;
  }
`;

const TypingIndicator = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
`;

const TypingDots = styled.div`
  display: flex;
  align-items: center;
  gap: 5px;
`;

const TypingDot = styled.span`
  width: 7px;
  height: 7px;

  border-radius: 50%;
  background: ${COLORS.accent};

  animation: ${typingAnimation} 1.4s infinite ease-in-out;

  &:nth-child(2) {
    animation-delay: 0.16s;
  }

  &:nth-child(3) {
    animation-delay: 0.32s;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export function CourseChat({ courseId }: { courseId: number }) {
  const userId = useAuthStore((state) => state.user?.id);
  const client = useQueryClient();

  const messagesContainerRef = useRef<HTMLDivElement>(null);

  const [sessionId, setSessionId] = useState<string>();
  const [question, setQuestion] = useState('');
  const [page, setPage] = useState(1);

  const [pendingQuestion, setPendingQuestion] = useState<string>();

  const historyKey = ['chat-history', userId, courseId] as const;

  const messagesKey = ['chat-messages', userId, courseId, sessionId] as const;

  const history = useQuery({
    queryKey: [...historyKey, page],
    queryFn: async ({ signal }) => (await learningApi.chatSessions(courseId, page, signal)).data,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const messages = useQuery({
    queryKey: messagesKey,
    queryFn: async ({ signal }) =>
      (await learningApi.chatMessages(courseId, sessionId!, signal)).data.messages,
    enabled: !!sessionId,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const send = useMutation({
    mutationFn: async (text: string) => (await learningApi.askAI(courseId, sessionId, text)).data,

    onMutate: async () => {
      if (sessionId) {
        await client.cancelQueries({
          queryKey: messagesKey,
          exact: true,
        });
      }
    },

    onSuccess: ({ answer, session_id }, text) => {
      const updatedMessagesKey = ['chat-messages', userId, courseId, session_id] as const;

      client.setQueryData<ChatMessage[]>(updatedMessagesKey, (previous) => [
        ...(previous ?? []),
        {
          id: -(previous?.length ?? 0) - 1,
          role: 'user',
          content: text,
        },
        {
          id: -(previous?.length ?? 0) - 2,
          role: 'assistant',
          content: answer,
        },
      ]);

      setSessionId(session_id);
      setPendingQuestion(undefined);
      setPage(1);

      void client.invalidateQueries({
        queryKey: historyKey,
      });

      void client.invalidateQueries({
        queryKey: updatedMessagesKey,
        exact: true,
      });
    },

    onError: (_error, text) => {
      setQuestion((current) => current || text);
      setPendingQuestion(undefined);
    },
  });

  const chatMessages = sessionId ? (messages.data ?? []) : [];

  const isLoadingMessages = !!sessionId && messages.isPending;

  const hasNextPage =
    !!history.data?.sessions.length && history.data.sessions.length === history.data.per_page;

  const showPagination = page > 1 || hasNextPage;

  const isEmpty =
    !isLoadingMessages && !messages.error && !pendingQuestion && chatMessages.length === 0;

  const canSend = !!question.trim() && !send.isPending && !isLoadingMessages;

  const selectSession = (id?: string) => {
    if (send.isPending) return;

    setSessionId(id);
    setQuestion('');
    setPendingQuestion(undefined);

    send.reset();
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!canSend) return;

    const text = question.trim();

    setPendingQuestion(text);
    setQuestion('');

    send.mutate(text);
  };

  useEffect(() => {
    const container = messagesContainerRef.current;

    if (!container) return;

    container.scrollTop = container.scrollHeight;
  }, [sessionId, messages.data, pendingQuestion, send.isPending]);

  return (
    <ChatLayout>
      <ChatSidebar>
        <CardTitle>Історія чатів</CardTitle>

        <Button
          type="button"
          $type="small"
          width="100%"
          $bgColor={COLORS.accent}
          $txtColor={COLORS.background}
          $brColor={COLORS.accent}
          $brWidth="2"
          onClick={() => selectSession()}
          disabled={send.isPending}
        >
          <ChatPlusIcon color={COLORS.background} />
          <TextBody $medium>Новий чат</TextBody>
        </Button>

        {history.isPending && <SmallText role="status">Завантажуємо історію…</SmallText>}

        {history.error && (
          <ChatError role="alert">
            {getErrorMessage(history.error, 'Не вдалося завантажити історію.')}
          </ChatError>
        )}

        <ChatHistoryList>
          {history.data?.sessions.map((session) => (
            <ChatHistoryItem
              type="button"
              key={session.session_id}
              $active={sessionId === session.session_id}
              aria-pressed={sessionId === session.session_id}
              onClick={() => selectSession(session.session_id)}
              disabled={send.isPending}
              title={session.first_question || 'Чат курсу'}
            >
              <ChatHistoryTitle $medium={sessionId === session.session_id}>
                {session.first_question || 'Чат курсу'}
              </ChatHistoryTitle>
            </ChatHistoryItem>
          ))}

          {history.isSuccess && !history.data.sessions.length && (
            <SmallText>Історія чатів поки порожня</SmallText>
          )}
        </ChatHistoryList>

        {showPagination && (
          <ChatPagination>
            <Button
              type="button"
              $type="small"
              width="auto"
              disabled={page === 1 || send.isPending}
              onClick={() => setPage((prev) => prev - 1)}
            >
              <SmallText>Попередня</SmallText>
            </Button>

            <SmallText>{page}</SmallText>

            <Button
              type="button"
              $type="small"
              width="auto"
              disabled={!hasNextPage || send.isPending}
              onClick={() => setPage((prev) => prev + 1)}
            >
              <SmallText>Наступна</SmallText>
            </Button>
          </ChatPagination>
        )}
      </ChatSidebar>

      <ChatMain>
        <ChatHeader>
          <CardTitle>AI-помічник курсу</CardTitle>

          <SmallText>Навчання на основі матеріалів курсу</SmallText>
        </ChatHeader>

        <ChatMessages ref={messagesContainerRef} role="log" aria-label="Повідомлення чату">
          {isLoadingMessages && <TextBody role="status">Завантажуємо повідомлення…</TextBody>}

          {sessionId && messages.error && (
            <ChatError role="alert">
              {getErrorMessage(messages.error, 'Не вдалося завантажити повідомлення.')}
            </ChatError>
          )}

          {isEmpty && (
            <ChatEmptyState>
              <CardTitle>Що бажаєте дізнатися?</CardTitle>
              <TextBody>
                Ставте запитання за матеріалами курсу, уточнюйте незрозумілі поняття та закріплюйте
                отримані знання.
              </TextBody>
            </ChatEmptyState>
          )}

          {chatMessages.map((message) => {
            const isUser = message.role === 'user';

            return (
              <ChatMessageItem key={message.id} $isUser={isUser}>
                <ChatMessageAuthor $isUser={isUser} $medium>
                  {isUser ? 'Ви' : 'AI-помічник'}
                </ChatMessageAuthor>

                <ChatMessageContent $isUser={isUser}>
                  {isUser ? (
                    <UserMessageText>{message.content}</UserMessageText>
                  ) : (
                    <MarkdownRenderer content={message.content} />
                  )}
                </ChatMessageContent>
              </ChatMessageItem>
            );
          })}

          {pendingQuestion && (
            <ChatMessageItem $isUser>
              <ChatMessageAuthor $isUser $medium>
                Ви
              </ChatMessageAuthor>

              <ChatMessageContent $isUser>
                <UserMessageText>{pendingQuestion}</UserMessageText>
              </ChatMessageContent>
            </ChatMessageItem>
          )}

          {send.isPending && pendingQuestion && (
            <TypingIndicator role="status">
              <SmallText $medium>AI-помічник</SmallText>

              <TypingDots>
                <TypingDot aria-hidden="true" />
                <TypingDot aria-hidden="true" />
                <TypingDot aria-hidden="true" />

                <SmallText>Формуємо відповідь…</SmallText>
              </TypingDots>
            </TypingIndicator>
          )}
        </ChatMessages>

        <ChatComposer onSubmit={submit}>
          <ChatComposerFields disabled={send.isPending}>
            <TextBody $medium>Запитання за матеріалами курсу</TextBody>

            <Textarea value={question} setValue={(value) => setQuestion(String(value ?? ''))} />

            <ChatComposerActions>
              <Button
                type="submit"
                disabled={!canSend}
                $bgColor={COLORS.accent}
                $txtColor={COLORS.background}
                $brColor={COLORS.accent}
                width="auto"
              >
                <TextBody $medium>{send.isPending ? 'Очікуємо відповідь…' : 'Надіслати'}</TextBody>
              </Button>
            </ChatComposerActions>
          </ChatComposerFields>

          {send.error && (
            <ChatError role="alert">
              {getErrorMessage(send.error, 'AI-помічник не відповів.')}
            </ChatError>
          )}

          <ChatDisclaimer>
            AI-помічник відповідає на основі матеріалів курсу та не замінює консультацію викладача.
          </ChatDisclaimer>
        </ChatComposer>
      </ChatMain>
    </ChatLayout>
  );
}
