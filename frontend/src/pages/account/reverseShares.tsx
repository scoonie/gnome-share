import {
  Accordion,
  ActionIcon,
  Anchor,
  Box,
  Button,
  Center,
  Group,
  List,
  Stack,
  Table,
  Text,
  Title,
  Tooltip,
} from "@mantine/core";
import { useClipboard } from "@mantine/hooks";
import { useModals } from "@mantine/modals";
import dayjs from "dayjs";
import { useEffect, useState } from "react";
import { TbInfoCircle, TbLink, TbPencil, TbPlus, TbTrash } from "react-icons/tb";
import { FormattedMessage } from "react-intl";
import Meta from "../../components/Meta";
import showReverseShareLinkModal from "../../components/account/showReverseShareLinkModal";
import showShareLinkModal from "../../components/account/showShareLinkModal";
import CenterLoader from "../../components/core/CenterLoader";
import showCreateReverseShareModal from "../../components/share/modals/showCreateReverseShareModal";
import showEditReverseShareModal from "../../components/share/modals/showEditReverseShareModal";
import useConfig from "../../hooks/config.hook";
import useTranslate from "../../hooks/useTranslate.hook";
import shareService from "../../services/share.service";
import { MyReverseShare, ShareFile } from "../../types/share.type";
import { byteToHumanSizeString } from "../../utils/fileSize.util";
import toast from "../../utils/toast.util";

const MyShares = () => {
  const modals = useModals();
  const clipboard = useClipboard();
  const t = useTranslate();

  const config = useConfig();

  const [reverseShares, setReverseShares] = useState<MyReverseShare[]>();

  const getReverseShares = () => {
    shareService
      .getMyReverseShares()
      .then((shares) => setReverseShares(shares));
  };

  useEffect(() => {
    getReverseShares();
  }, []);

  if (!reverseShares) return <CenterLoader />;
  return (
    <>
      <Meta title={t("account.reverseShares.title")} />
      <Group justify="space-between" align="baseline" mb={20}>
        <Group align="center" gap={3} mb={30}>
          <Title order={3}>
            <FormattedMessage id="account.reverseShares.title" />
          </Title>
          <Tooltip
            position="bottom"
            multiline
            w={220}
            label={t("account.reverseShares.description")}
            events={{ hover: true, focus: false, touch: true }}
          >
            <ActionIcon>
              <TbInfoCircle />
            </ActionIcon>
          </Tooltip>
        </Group>
        <Button
          onClick={() =>
            showCreateReverseShareModal(
              modals,
              config.get("smtp.enabled"),
              config.get("share.maxExpiration"),
              config.get("share.maxSize"),
              getReverseShares,
            )
          }
          leftSection={<TbPlus size={20} />}
        >
          <FormattedMessage id="common.button.create" />
        </Button>
      </Group>
      {reverseShares.length == 0 ? (
        <Center style={{ height: "70vh" }}>
          <Stack align="center" gap={10}>
            <Title order={3}>
              <FormattedMessage id="account.reverseShares.title.empty" />
            </Title>
            <Text>
              <FormattedMessage id="account.reverseShares.description.empty" />
            </Text>
          </Stack>
        </Center>
      ) : (
        <Box style={{ display: "block", overflowX: "auto" }}>
          <Table>
            <thead>
              <tr>
                <th>
                  <FormattedMessage id="account.reverseShares.table.name" />
                </th>
                <th>
                  <FormattedMessage id="account.reverseShares.table.shares" />
                </th>
                <th>
                  <FormattedMessage id="account.reverseShares.table.remaining" />
                </th>
                <th>
                  <FormattedMessage id="account.reverseShares.table.max-size" />
                </th>
                <th>
                  <FormattedMessage id="account.reverseShares.table.expires" />
                </th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {reverseShares.map((reverseShare) => (
                <tr key={reverseShare.id}>
                  <td style={{ maxWidth: 200 }}>
                    <Text size="sm" truncate>
                      {reverseShare.name}
                    </Text>
                    {!reverseShare.isOwner && (
                      <Text size="xs" c="dimmed">
                        <FormattedMessage id="account.reverseShares.table.shared-with-you" />
                      </Text>
                    )}
                  </td>
                  <td style={{ width: 220 }}>
                    {reverseShare.shares.length == 0 ? (
                      <Text c="dimmed" size="sm">
                        <FormattedMessage id="account.reverseShares.table.no-shares" />
                      </Text>
                    ) : (
                      <Accordion>
                        <Accordion.Item
                          value="customization"
                          style={{ borderBottom: "none" }}
                        >
                          <Accordion.Control p={0}>
                            <Text size="sm">
                              {reverseShare.shares.length == 1
                                ? `1 ${t(
                                    "account.reverseShares.table.count.singular",
                                  )}`
                                : `${reverseShare.shares.length} ${t(
                                    "account.reverseShares.table.count.plural",
                                  )}`}
                            </Text>
                          </Accordion.Control>
                          <Accordion.Panel>
                            {reverseShare.shares.map((share) => (
                              <Stack key={share.id} mb={8} gap={2}>
                                <Group gap={4}>
                                  <Anchor
                                    href={`${window.location.origin}/share/${share.id}`}
                                    target="_blank"
                                  >
                                    <Text maw={120} truncate>
                                      {share.id}
                                    </Text>
                                  </Anchor>
                                  <ActionIcon
                                    color="maroon"
                                    variant="light"
                                    size={25}
                                    onClick={() => {
                                      if (window.isSecureContext) {
                                        clipboard.copy(
                                          `${window.location.origin}/s/${share.id}`,
                                        );
                                        toast.success(
                                          t("common.notify.copied-link"),
                                        );
                                      } else {
                                        showShareLinkModal(modals, share.id);
                                      }
                                    }}
                                  >
                                    <TbLink />
                                  </ActionIcon>
                                </Group>
                                <Text size="xs" c="dimmed">
                                  {t("account.reverseShares.table.uploaded-at")}: {dayjs(share.createdAt).format("LLL")}
                                </Text>
                                <Text size="xs" c="dimmed">
                                  {t("account.reverseShares.table.file-count", {
                                    count: share.files?.length ?? 0,
                                  })}
                                </Text>
                                {share.files && share.files.length > 0 && (
                                  <List size="xs" mt={4} listStyleType="disc" c="dimmed" pl={8}>
                                    {share.files.map((file: ShareFile) => (
                                      <List.Item key={file.id}>
                                        {file.name}
                                      </List.Item>
                                    ))}
                                  </List>
                                )}
                              </Stack>
                            ))}
                          </Accordion.Panel>
                        </Accordion.Item>
                      </Accordion>
                    )}
                  </td>
                  <td>{reverseShare.remainingUses}</td>
                  <td>
                    {byteToHumanSizeString(reverseShare.maxShareSize)}
                  </td>
                  <td>
                    {dayjs(reverseShare.shareExpiration).format("LLL")}
                  </td>
                  <td>
                    <Group justify="flex-end">
                      {reverseShare.isOwner && (
                        <ActionIcon
                          color="maroon"
                          variant="light"
                          size={25}
                          onClick={() => {
                            if (window.isSecureContext) {
                              clipboard.copy(
                                `${window.location.origin}/upload/${
                                  reverseShare.token
                                }`,
                              );
                              toast.success(t("common.notify.copied-link"));
                            } else {
                              showReverseShareLinkModal(
                                modals,
                                reverseShare.token,
                              );
                            }
                          }}
                        >
                          <TbLink />
                        </ActionIcon>
                      )}
                      {reverseShare.isOwner && (
                        <ActionIcon
                          color="maroon"
                          variant="light"
                          size={25}
                          onClick={() =>
                            showEditReverseShareModal(
                              modals,
                              reverseShare,
                              getReverseShares,
                            )
                          }
                        >
                          <TbPencil />
                        </ActionIcon>
                      )}
                      {reverseShare.isOwner && (
                        <ActionIcon
                          color="red"
                          variant="light"
                          size={25}
                          onClick={() => {
                            modals.openConfirmModal({
                              title: t(
                                "account.reverseShares.modal.delete.title",
                              ),
                              children: (
                                <Text size="sm">
                                  <FormattedMessage id="account.reverseShares.modal.delete.description" />
                                </Text>
                              ),
                              confirmProps: {
                                color: "red",
                              },
                              labels: {
                                confirm: t("common.button.delete"),
                                cancel: t("common.button.cancel"),
                              },
                              onConfirm: () => {
                                shareService.removeReverseShare(
                                  reverseShare.id,
                                );
                                setReverseShares(
                                  reverseShares.filter(
                                    (item) => item.id !== reverseShare.id,
                                  ),
                                );
                              },
                            });
                          }}
                        >
                          <TbTrash />
                        </ActionIcon>
                      )}
                    </Group>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Box>
      )}
    </>
  );
};

export default MyShares;