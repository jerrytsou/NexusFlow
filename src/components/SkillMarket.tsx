import React, { useState, useEffect } from "react";
import {
  Modal,
  Card,
  List,
  Tag,
  Button,
  Space,
  Input,
  Typography,
  Empty,
  message,
} from "antd";
import {
  DownloadOutlined,
  CheckCircleOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import { useSkillStore } from "../store/useSkillStore";
import { Skill } from "../types";

const { Title, Text, Paragraph } = Typography;

interface SkillMarketProps {
  visible: boolean;
  onCancel: () => void;
}

const SkillMarket: React.FC<SkillMarketProps> = ({ visible, onCancel }) => {
  const [searchKeyword, setSearchKeyword] = useState("");
  const [filteredSkills, setFilteredSkills] = useState<Skill[]>([]);

  const skills = useSkillStore((state) => state.skills);
  const installSkill = useSkillStore((state) => state.installSkill);
  const uninstallSkill = useSkillStore((state) => state.uninstallSkill);
  const searchSkills = useSkillStore((state) => state.searchSkills);

  useEffect(() => {
    if (searchKeyword.trim()) {
      setFilteredSkills(searchSkills(searchKeyword));
    } else {
      setFilteredSkills(skills);
    }
  }, [searchKeyword, skills]);

  const handleInstall = (skillId: string) => {
    installSkill(skillId);
    message.success("技能安装成功！");
  };

  const handleUninstall = (skillId: string) => {
    uninstallSkill(skillId);
    message.success("技能已卸载");
  };

  return (
    <Modal
      title={
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ fontSize: 18, fontWeight: "bold" }}>技能市场</span>
          <Tag color="blue">{skills.length} 个技能</Tag>
        </div>
      }
      open={visible}
      onCancel={onCancel}
      width={1000}
      footer={null}
      style={{ top: 20 }}
    >
      <div style={{ marginBottom: 20 }}>
        <Input
          placeholder="搜索技能名称、描述或标签..."
          value={searchKeyword}
          onChange={(e) => setSearchKeyword(e.target.value)}
          prefix={<SearchOutlined />}
          size="large"
        />
      </div>

      {filteredSkills.length === 0 ? (
        <Empty description="暂无匹配的技能" />
      ) : (
        <List
          grid={{ gutter: 16, column: 2 }}
          dataSource={filteredSkills}
          renderItem={(skill) => (
            <List.Item>
              <Card
                title={
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <span>{skill.name}</span>
                    <Space>
                      {skill.isOfficial && <Tag color="blue">官方</Tag>}
                      {skill.isInstalled && <Tag color="green">已安装</Tag>}
                    </Space>
                  </div>
                }
                extra={
                  <div style={{ fontSize: 12, color: "#9ca3af" }}>
                    v{skill.version} | {skill.author}
                  </div>
                }
                actions={[
                  skill.isInstalled ? (
                    <Button
                      type="text"
                      danger
                      onClick={() => handleUninstall(skill.id)}
                    >
                      卸载
                    </Button>
                  ) : (
                    <Button
                      type="primary"
                      icon={<DownloadOutlined />}
                      onClick={() => handleInstall(skill.id)}
                    >
                      安装
                    </Button>
                  ),
                ]}
              >
                <Paragraph
                  ellipsis={{ rows: 2 }}
                  style={{ color: "#e5e7eb", marginBottom: 12 }}
                >
                  {skill.description}
                </Paragraph>

                <div style={{ marginBottom: 12 }}>
                  {skill.tags.map((tag) => (
                    <Tag key={tag} color="default" style={{ marginBottom: 4 }}>
                      {tag}
                    </Tag>
                  ))}
                </div>

                <div style={{ fontSize: 12, color: "#9ca3af" }}>
                  <div>
                    触发方式：
                    {skill.trigger.type === "manual"
                      ? "手动"
                      : skill.trigger.type === "keyword"
                        ? "关键词"
                        : skill.trigger.type === "cron"
                          ? "定时"
                          : "事件"}
                  </div>
                  <div>执行步骤：{skill.steps.length} 步</div>
                </div>
              </Card>
            </List.Item>
          )}
        />
      )}
    </Modal>
  );
};

export default SkillMarket;
